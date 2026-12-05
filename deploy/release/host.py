#!/usr/bin/env python3
"""Bounded Linux release operations invoked by run.mjs over verified SSH.

The coordinator embeds this module and recovery.py from its frozen checkout.
The host receives no arbitrary command string from an operator manifest.
"""
import base64
import hashlib
import fcntl
import json
import os
from pathlib import Path
import shutil
import subprocess
import time
import recovery

TARGETS = {
    'production': {'directory': '/var/www/mofacts', 'project': 'mofacts',
                   'envFile': '/var/www/mofacts/.env', 'composeFiles': ['docker-compose.yaml',
                   'docker-compose.change-streams.yaml', 'docker-compose.security-audit-receipt.yaml']},
    'staging2': {'directory': '/opt/mofacts/deploy', 'project': 'staging2',
                 'envFile': '/etc/mofacts/.env.self-hosted', 'composeFiles': ['docker-compose.yml',
                 'docker-compose.staging2-runtime.yml', 'security-audit-receiver-release.compose.yml']},
}
IMAGE_FILE = '/etc/mofacts/release/images.compose.json'
RECEIPT = '/etc/mofacts/release/release-receipt.json'


def command(args, timeout=180, input_bytes=None):
    result = subprocess.run(args, input=input_bytes, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=timeout)
    recovery.require(result.returncode == 0, 'Host command failed: ' + ' '.join(args[:2]) + ' (exit ' + str(result.returncode) + ')')
    return result.stdout.decode('utf-8').strip()


def compose(target, *args, images=True):
    spec = TARGETS[target]
    result = ['docker', 'compose', '-p', spec['project'], '--env-file', spec['envFile']]
    for file in spec['composeFiles']:
        result.extend(['-f', str(Path(spec['directory']) / file)])
    if images and Path(IMAGE_FILE).exists():
        result.extend(['-f', IMAGE_FILE])
    return result + list(args)


def inspect(container):
    # Never retain unrestricted inspect, environment, commands or learner data.
    template = '{"id":{{json .Id}},"image":{{json .Image}},"state":{{json .State.Status}},"exitCode":{{json .State.ExitCode}},"health":{{json .State.Health.Status}},"mounts":{{json .Mounts}},"project":{{json (index .Config.Labels "com.docker.compose.project")}},"service":{{json (index .Config.Labels "com.docker.compose.service")}}}'
    # Init jobs have no health object. Read health independently with an explicit guard.
    template = template.replace('{{json .State.Health.Status}}', '{{with index .State "Health"}}{{json .Status}}{{else}}null{{end}}')
    return json.loads(command(['docker', 'inspect', '--format', template, container]))


def inventory(target):
    args = ['docker', 'ps', '-aq']
    if target == 'staging2':
        args.extend(['--filter', 'label=com.docker.compose.project=' + TARGETS[target]['project']])
    ids = command(args).splitlines()
    recovery.require(len(ids) == 4, 'Unexpected complete service inventory')
    rows = []
    for identifier in ids:
        item = inspect(identifier)
        recovery.require(item['project'] == TARGETS[target]['project'], 'Unexpected Compose owner')
        rows.append({'service': item['project'] + '/' + item['service'],
                     'engineImageReference': item['image'], 'containerId': item['id'],
                     'health': item['health'], 'state': item['state'], 'exitCode': item['exitCode']})
    recovery.require(len({row['service'] for row in rows}) == 4, 'Duplicate service')
    return sorted(rows, key=lambda row: row['service'])


def destinations(target, updates):
    spec = TARGETS[target]
    paths = {spec['envFile'], RECEIPT}
    paths.update(str(Path(spec['directory']) / name) for name in spec['composeFiles'])
    for name in ['mofacts', 'mongodb']:
        identifier = command(compose(target, 'ps', '-aq', name))
        recovery.require(identifier, 'Missing affected container')
        for mount in inspect(identifier)['mounts']:
            if mount['Type'] == 'bind' and Path(mount['Source']).is_file():
                paths.add(mount['Source'])
            if mount['Type'] == 'bind' and mount['Destination'] in ['/mofactsAssets_override', '/docker-entrypoint-initdb.d', '/opt/mofacts-mongodb']:
                root = Path(mount['Source'])
                recovery.require(root.is_dir() and not root.is_symlink(), 'Unsafe runtime asset configuration directory')
                selected = list(root.rglob('*'))
                recovery.require(len(selected) <= 128 and all(not file.is_symlink() for file in selected), 'Unbounded or linked runtime configuration')
                paths.update(str(file) for file in selected if file.is_file())
    if target == 'production':
        paths.add('/etc/apache2/sites-available/000-default-le-ssl.conf')
    for row in updates:
        file = Path(row['destination'])
        roots = [Path(spec['directory']), Path('/etc/mofacts'), Path('/mofactsAssets_override')]
        allowed = any(file.is_relative_to(root) and file != root for root in roots)
        allowed = allowed or (target == 'production' and str(file) == '/etc/apache2/sites-available/000-default-le-ssl.conf')
        recovery.require(allowed and row['mode'] in ['0600', '0644', '0755'], 'Unapproved runtime destination or mode')
        paths.add(str(file))
    paths.add(IMAGE_FILE)
    return [{'path': name, 'required': name not in {IMAGE_FILE} and name not in
             {row['destination'] for row in updates if row.get('newFile') is True}} for name in sorted(paths)]


def observed(target, updates, changed_services=()):
    recovery.require(target in TARGETS and os.geteuid() == 0, 'Unknown target or missing operator privilege')
    command(compose(target, 'config', '--quiet'))
    files = destinations(target, updates)
    for row in files:
        recovery.regular(row['path'], missing=not row['required'])
    rows = inventory(target)
    app = next(row for row in rows if row['service'].endswith('/mofacts'))
    fingerprint = []
    for row in files:
        info = recovery.regular(row['path'], missing=not row['required'])
        fingerprint.append({'path': row['path'], 'sha256': recovery.digest(row['path']) if info else None,
                            'mode': info.st_mode & 0o777 if info else None,
                            'uid': info.st_uid if info else None, 'gid': info.st_gid if info else None})
    observation = {'target': target, 'sudo': True, 'composeProject': TARGETS[target]['project'],
                   'appHealthy': app['health'] == 'healthy', 'kernel': command(['uname', '-r']),
                   'freeBytes': shutil.disk_usage('/var/lib/docker').free, 'services': rows,
                   'files': fingerprint, 'capturedAt': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}
    data_bytes = 0
    for service in ['mongodb', 'redis']:
        if service in changed_services:
            identifier = command(compose(target, 'ps', '-aq', service))
            destination = '/data/db' if service == 'mongodb' else '/data'
            volumes = [row for row in inspect(identifier)['mounts'] if row['Type'] == 'volume' and row['Destination'] == destination]
            recovery.require(len(volumes) == 1 and volumes[0]['Name'].startswith(TARGETS[target]['project'] + '_'), 'Unowned recovery volume')
            volume = json.loads(command(['docker', 'volume', 'inspect', volumes[0]['Name']]))[0]
            mount = Path(volume['Mountpoint'])
            recovery.require(str(mount) == '/var/lib/docker/volumes/' + volumes[0]['Name'] + '/_data' and mount.resolve() == mount, 'Unexpected recovery volume path')
            data_bytes += int(command(['du', '-sb', str(mount)]).split()[0]) * 3
    observation['dataRecoveryBytes'] = data_bytes
    observation['source'] = json.loads(command(['docker', 'exec', app['containerId'], 'cat', '/opt/mofacts-source-observation.json'])) if app['state'] == 'running' else None
    observation['receipt'] = json.loads(Path(RECEIPT).read_text())
    identity = {'services': rows, 'files': fingerprint}
    observation['fingerprint'] = hashlib.sha256(json.dumps(identity, sort_keys=True).encode()).hexdigest()
    observation['runtimeFingerprint'] = hashlib.sha256(json.dumps({'services': rows, 'files': [row for row in fingerprint if row['path'] != RECEIPT]}, sort_keys=True).encode()).hexdigest()
    return observation


def service_contract(target, service):
    identifier = command(compose(target, 'ps', '-q', service))
    recovery.require(identifier, 'Missing persistent service')
    if service == 'mongodb':
        return json.loads(command(['docker', 'exec', identifier, 'mongosh', '--quiet', '--nodb', '--eval', MONGO_CONTRACT]))
    authenticated = command(['docker', 'exec', identifier, 'sh', '-c',
                             'REDISCLI_AUTH="$MOFACTS_REDIS_PASSWORD" redis-cli --no-auth-warning PING'])
    denied = command(['docker', 'exec', identifier, 'sh', '-c', 'unset REDISCLI_AUTH; redis-cli PING'])
    recovery.require(authenticated == 'PONG' and 'NOAUTH' in denied, 'Redis authentication contract failed')
    return {'authenticated': True, 'anonymousDenied': True}


MONGO_CONTRACT = r'''
const e=process.env;
const connect=(u,p,d)=>{const connection=new Mongo('mongodb://127.0.0.1:27017/?replicaSet='+encodeURIComponent(e.MOFACTS_MONGO_REPLICA_SET_NAME));if(connection.getDB(d).auth(u,p).ok!==1)throw Error('Database authentication failed');return connection;};
const root=connect(e.MONGO_INITDB_ROOT_USERNAME,e.MONGO_INITDB_ROOT_PASSWORD,'admin').getDB('admin');
const hello=root.runCommand({hello:1});
if(!hello.isWritablePrimary||hello.setName!==e.MOFACTS_MONGO_REPLICA_SET_NAME)throw Error('Replica-set contract failed');
const fcv=root.runCommand({getParameter:1,featureCompatibilityVersion:1});
if(fcv.ok!==1||fcv.featureCompatibilityVersion.targetVersion)throw Error('Feature compatibility migration in progress');
const app=connect(e.MOFACTS_MONGO_APP_USERNAME,e.MOFACTS_MONGO_APP_PASSWORD,e.MOFACTS_MONGO_APP_DATABASE).getDB(e.MOFACTS_MONGO_APP_DATABASE);
if(app.runCommand({listCollections:1,nameOnly:true,authorizedCollections:true,cursor:{batchSize:1}}).ok!==1)throw Error('Application authentication failed');
let denied=false;try{const r=new Mongo('mongodb://127.0.0.1:27017').getDB(e.MOFACTS_MONGO_APP_DATABASE).runCommand({listCollections:1,cursor:{batchSize:1}});denied=r.code===13;}catch(x){denied=x.code===13;}
if(!denied)throw Error('Anonymous access was not denied');
const users=root.runCommand({usersInfo:{forAllDBs:true},showCredentials:false});
if(users.ok!==1)throw Error('Role preservation metadata unavailable');
const normalized=users.users.map(u=>({user:u.user,db:u.db,roles:u.roles.map(r=>({role:r.role,db:r.db})).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))})).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
print(JSON.stringify({featureCompatibilityVersion:fcv.featureCompatibilityVersion.version,replicaSet:hello.setName,rolesHash:require('crypto').createHash('sha256').update(JSON.stringify(normalized)).digest('hex'),authenticated:true,anonymousDenied:true}));
'''


def safe_run(name):
    recovery.require(isinstance(name, str) and 1 <= len(name) <= 80
                     and all(char.isalnum() or char in '-_' for char in name), 'Invalid run identity')
    return Path('/etc/mofacts/service-releases') / name


def capture(request):
    target = request['target']
    before = observed(target, request['updates'])
    recovery.require(before['fingerprint'] == request['fingerprint'], 'Target changed since preflight')
    directory = safe_run(request['runId'])
    directory.parent.mkdir(mode=0o700, exist_ok=True)
    result = recovery.capture(destinations(target, request['updates']), directory)
    recovery.write_json(directory / 'before.json', before)
    previous = {row['service'].split('/')[1]: {'image': row['engineImageReference']} for row in before['services']}
    recovery.write_json(directory / 'previous-images.json', {'services': previous})
    contracts = {service: service_contract(target, service) for service in ['mongodb', 'redis']}
    recovery.write_json(directory / 'service-contracts.json', contracts)
    recovery.write_json(directory / 'runtime-updates.json', [{'destination': row['destination'], 'mode': row['mode'],
                                                           'newFile': row.get('newFile', False)} for row in request['updates']])
    recovery.write_json(directory / 'capture.json', {**result, 'target': target, 'fingerprint': before['fingerprint']})
    return {**result, 'directory': str(directory), 'fingerprint': before['fingerprint']}


def install_file(destination, content, mode):
    import tempfile
    recovery.regular(destination, missing=True)
    handle, temporary = tempfile.mkstemp(prefix='.mofacts-release-', dir=Path(destination).parent)
    try:
        with os.fdopen(handle, 'wb') as stream:
            stream.write(content)
            stream.flush()
            os.fsync(stream.fileno())
        os.chmod(temporary, int(mode, 8))
        os.replace(temporary, destination)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def snapshot_volume(target, service, directory):
    identifier = command(compose(target, 'ps', '-aq', service))
    destination = '/data/db' if service == 'mongodb' else '/data'
    mounts = [m for m in inspect(identifier)['mounts'] if m['Destination'] == destination and m['Type'] == 'volume']
    recovery.require(len(mounts) == 1 and mounts[0]['Name'].startswith(TARGETS[target]['project'] + '_'), 'Unowned service volume')
    volume = json.loads(command(['docker', 'volume', 'inspect', mounts[0]['Name']]))[0]
    mount = Path(volume['Mountpoint'])
    recovery.require(str(mount) == '/var/lib/docker/volumes/' + mounts[0]['Name'] + '/_data'
                     and mount.resolve() == mount, 'Unexpected volume path')
    size = int(command(['du', '-sb', str(mount)]).split()[0])
    recovery.require(shutil.disk_usage(directory).free > 3 * size + 2 * 1024**3, 'Insufficient cold-backup capacity')
    archive = directory / (service + '-data.tar')
    command(['tar', '--numeric-owner', '--acls', '--xattrs', '-cpf', str(archive), '-C', str(mount), '.'], timeout=600)
    command(['tar', '-tf', str(archive)], timeout=600)
    result = {'volume': mounts[0]['Name'], 'mount': str(mount), 'archive': archive.name, 'sha256': recovery.digest(archive)}
    recovery.write_json(directory / (service + '-data.json'), result)
    return result


def apply(request):
    target = request['target']
    directory = safe_run(request['runId'])
    saved = json.loads((directory / 'capture.json').read_text())
    recovery.verify(directory, request['recoverySha256'])
    before = observed(target, request['updates'])
    recovery.require(saved['fingerprint'] == before['fingerprint'], 'Target changed since recovery capture')
    recovery.require(not (directory / 'mutation-started.json').exists(), 'Interrupted mutation requires observation and recovery')
    changed = request['changedServices']
    recovery.require(changed and set(changed) <= {'mofacts', 'mongodb', 'mongodb-replica-init', 'redis'}, 'Invalid changed services')
    if 'mongodb' in changed:
        recovery.require('mongodb-replica-init' in changed, 'MongoDB and initializer must change together')
    images = {row['service'].split('/')[1]: row['image'] for row in request['services']}
    recovery.require(set(images) == {'mofacts', 'mongodb', 'mongodb-replica-init', 'redis'}, 'Incomplete image set')
    recovery.require(images['mongodb'] == images['mongodb-replica-init'], 'MongoDB and initializer images differ')
    for row in request['services']:
        service = row['service'].split('/')[1]
        publication = row['publishedImage']
        live = next(item for item in before['services'] if item['service'].endswith('/' + service))
        if service not in changed:
            recovery.require(live['engineImageReference'] in [publication['digest'], publication['configDigest'], publication.get('platformManifestDigest')], 'Undeclared service image change')
    for image in set(images.values()):
        recovery.require('@sha256:' in image and len(image.split('@sha256:')[-1]) == 64, 'Immutable images required')
        command(['docker', 'pull', image], timeout=600)
    recovery.write_json(directory / 'mutation-started.json', {'target': target, 'changedServices': changed})
    command(compose(target, 'stop', 'mofacts'))
    for service in ['mongodb', 'redis']:
        if service in changed:
            if service == 'redis':
                identifier = command(compose(target, 'ps', '-q', service))
                command(['docker', 'exec', identifier, 'sh', '-c', 'REDISCLI_AUTH="$MOFACTS_REDIS_PASSWORD" redis-cli --no-auth-warning SAVE'])
            # Resolve the volume while the stopped container remains owned by Compose.
            command(compose(target, 'stop', service))
            snapshot_volume(target, service, directory)
    for row in request['updates']:
        content = base64.b64decode(row['contentBase64'], validate=True)
        recovery.require(hashlib.sha256(content).hexdigest() == row['sha256'], 'Incoming runtime input mismatch')
        install_file(row['destination'], content, row['mode'])
    Path(IMAGE_FILE).parent.mkdir(mode=0o755, exist_ok=True)
    install_file(IMAGE_FILE, (json.dumps({'services': {name: {'image': image} for name, image in images.items()}}) + '\n').encode(), '0644')
    command(compose(target, 'config', '--quiet'))
    if any(row['destination'].startswith('/etc/apache2/') for row in request['updates']):
        command(['apache2ctl', 'configtest'])
        command(['systemctl', 'reload', 'apache2'])
    for service in ['mongodb', 'redis']:
        if service in changed:
            command(compose(target, 'up', '-d', '--no-deps', '--no-build', '--pull', 'never', '--wait', '--wait-timeout', '180', service), timeout=210)
    if 'mongodb' in changed:
        command(compose(target, 'up', '-d', '--no-deps', '--no-build', '--pull', 'never', 'mongodb-replica-init'))
        initializer = command(compose(target, 'ps', '-aq', 'mongodb-replica-init'))
        recovery.require(command(['docker', 'wait', initializer]) == '0', 'Replica initialization failed')
    contracts = json.loads((directory / 'service-contracts.json').read_text())
    for service in ['mongodb', 'redis']:
        recovery.require(service_contract(target, service) == contracts[service], 'Persistent-service contract changed')
    # Conservatively record write resumption BEFORE starting the application.
    recovery.write_json(directory / 'writes-resumed.json', {'state': 'application-start-requested'})
    if 'mofacts' in changed:
        command(compose(target, 'up', '-d', '--no-deps', '--no-build', '--pull', 'never', '--wait', '--wait-timeout', '180', 'mofacts'), timeout=210)
    else:
        command(compose(target, 'start', 'mofacts'))
    deadline = time.monotonic() + 180
    while time.monotonic() < deadline:
        result = observed(target, request['updates'])
        if result['appHealthy']:
            recovery.write_json(directory / 'technical.json', result)
            return result
        time.sleep(2)
    raise ValueError('Application readiness deadline exceeded; acceptance remains pending')


def restore(request):
    target = request['target']
    directory = safe_run(request['runId'])
    recovery.verify(directory, request['recoverySha256'])
    data_files = list(directory.glob('*-data.json'))
    recovery.require(not data_files or not (directory / 'writes-resumed.json').exists(),
                     'New writes may exist: data reconciliation is required before snapshot restoration')
    recovery.regular(directory / 'previous-images.json')
    previous = json.loads((directory / 'previous-images.json').read_text())
    recovery.require(set(previous) == {'services'} and set(previous['services']) == {'mofacts', 'mongodb', 'mongodb-replica-init', 'redis'}, 'Incomplete previous image inventory')
    baseline = json.loads((directory / 'before.json').read_text())
    for row in baseline['services']:
        name = row['service'].split('/')[1]
        image = previous['services'][name]['image']
        recovery.require(image == row['engineImageReference'] and image.startswith('sha256:') and len(image) == 71, 'Previous image identity differs')
        command(['docker', 'image', 'inspect', '--format', '{{.Id}}', image])
    # Validate every archive and volume identity before stopping any service.
    data = []
    for file in data_files:
        item = json.loads(file.read_text())
        service = file.name.removesuffix('-data.json')
        recovery.require(service in ['mongodb', 'redis'] and item['archive'] == service + '-data.tar', 'Invalid data recovery entry')
        recovery.regular(directory / item['archive'])
        recovery.require(recovery.digest(directory / item['archive']) == item['sha256'], 'Corrupt cold backup')
        current = json.loads(command(['docker', 'volume', 'inspect', item['volume']]))[0]
        recovery.require(item['volume'].startswith(TARGETS[target]['project'] + '_')
                         and item['mount'] == '/var/lib/docker/volumes/' + item['volume'] + '/_data'
                         and current['Mountpoint'] == item['mount'] and Path(item['mount']).resolve() == Path(item['mount']), 'Volume recovery identity changed')
        data.append((service, item))
    command(compose(target, 'stop', 'mofacts'))
    for service, item in data:
        command(compose(target, 'stop', service))
        mount = Path(item['mount'])
        retained = directory / (service + '-failed-data')
        recovery.require(not retained.exists(), 'Failed-candidate data already retained; inspect interrupted restoration')
        retained.mkdir(mode=0o700)
        for child in mount.iterdir():
            shutil.move(str(child), retained / child.name)
        command(['tar', '--numeric-owner', '--acls', '--xattrs', '-xpf', str(directory / item['archive']), '-C', str(mount)], timeout=600)
    recovery.restore(directory, request['recoverySha256'], writers_stopped=True)
    # Use a temporary Compose override to resolve the retained local images;
    # leave the original configuration bytes (including absence) intact.
    recovery_override = directory / 'previous-images.json'
    def restoring(*args):
        return compose(target, images=True) + ['-f', str(recovery_override)] + list(args)
    if target == 'production':
        command(['apache2ctl', 'configtest'])
        command(['systemctl', 'reload', 'apache2'])
    changed = json.loads((directory / 'mutation-started.json').read_text())['changedServices']
    for service in ['mongodb', 'redis']:
        if service not in changed:
            continue
        command(restoring('up', '-d', '--no-deps', '--no-build', '--pull', 'never', '--wait', '--wait-timeout', '180', service), timeout=210)
    if 'mongodb' in changed:
        command(restoring('up', '-d', '--no-deps', '--no-build', '--pull', 'never', 'mongodb-replica-init'))
        initializer = command(compose(target, 'ps', '-aq', 'mongodb-replica-init'))
        recovery.require(command(['docker', 'wait', initializer]) == '0', 'Restored initializer failed')
    contracts = json.loads((directory / 'service-contracts.json').read_text())
    for service in ['mongodb', 'redis']:
        recovery.require(service_contract(target, service) == contracts[service], 'Restored service contract differs')
    command(restoring('up', '-d', '--no-deps', '--no-build', '--pull', 'never', '--wait', '--wait-timeout', '180', 'mofacts'), timeout=210)
    result = observed(target, request['updates'])
    recovery.require(result['appHealthy'] and all(previous['services'][row['service'].split('/')[1]]['image'] == row['engineImageReference'] for row in result['services']), 'Restored service identity or health differs')
    recovery.write_json(directory / 'restored.json', result)
    return result


def dispatch(request):
    os.umask(0o077)
    action = request['action']
    recovery.require(request['target'] in TARGETS and os.geteuid() == 0, 'Invalid target or privileges')
    if action == 'observe':
        return observed(request['target'], request['updates'], request.get('changedServices', ()))
    if action == 'qualification-observation':
        directory = safe_run(request['runId'])
        recovery.regular(directory / 'runtime-updates.json')
        result = observed(request['target'], json.loads((directory / 'runtime-updates.json').read_text()))
        result['receiptObservation'] = json.loads(command(['/usr/local/libexec/mofacts-security-audit/release-receipt.sh', 'read-v2'], timeout=300))
        accepted = safe_run(request['runId']) / 'acceptance.json'
        recovery.regular(accepted)
        result['acceptanceSha256'] = recovery.digest(accepted)
        technical = safe_run(request['runId']) / 'technical.json'
        recovery.regular(technical)
        result['deploymentVerifiedAt'] = json.loads(technical.read_text())['capturedAt']
        return result
    if action == 'install-receipt':
        recovery.require((safe_run(request['runId']) / 'technical.json').exists(), 'Technical verification required before receipt')
        data = base64.b64decode(request['contentBase64'], validate=True)
        recovery.require(0 < len(data) <= 8192, 'Invalid receipt size')
        installed = json.loads(command(['/usr/local/libexec/mofacts-security-audit/release-receipt.sh', 'install-v2'], timeout=300, input_bytes=data))
        recovery.require(installed['state'] == 'receipt-installed-unqualified', 'Receipt installation failed')
        readback = json.loads(command(['/usr/local/libexec/mofacts-security-audit/release-receipt.sh', 'read-v2'], timeout=300))
        recovery.require(readback['state'] == 'observed' and readback['result'] == 'MATCH', 'Receipt readback failed')
        return {'state': 'receipt-installed-unqualified'}
    if action == 'capture':
        return capture(request)
    if action == 'apply':
        try:
            return apply(request)
        except Exception:
            directory = safe_run(request['runId'])
            if (directory / 'mutation-started.json').exists():
                recovery.write_json(directory / 'failed.json', {'state': 'operation-failed'})
                # Data restoration itself refuses after possible new writes.
                restore(request)
            raise
    if action == 'restore':
        return restore(request)
    if action == 'status':
        directory = safe_run(request['runId'])
        current = observed(request['target'], request['updates'])
        technical = directory / 'technical.json'
        return {'observation': current, 'captured': (directory / 'capture.json').exists(),
                'mutationStarted': (directory / 'mutation-started.json').exists(),
                'writesResumed': (directory / 'writes-resumed.json').exists(),
                'capture': json.loads((directory / 'capture.json').read_text()) if (directory / 'capture.json').exists() else None,
                'restoredFingerprint': json.loads((directory / 'restored.json').read_text())['fingerprint'] if (directory / 'restored.json').exists() else None,
                'technicalFingerprint': json.loads(technical.read_text())['fingerprint'] if technical.exists() else None}
    if action == 'retain-acceptance':
        directory = safe_run(request['runId'])
        recovery.require(directory.is_dir() and stat_private(directory), 'Missing private release directory')
        before = observed(request['target'], request['updates'])
        recovery.require(before['fingerprint'] == request['fingerprint'], 'Target changed before acceptance recording')
        data = base64.b64decode(request['contentBase64'], validate=True)
        recovery.require(hashlib.sha256(data).hexdigest() == request['sha256'], 'Acceptance bytes differ')
        destination = directory / 'acceptance.json'
        if destination.exists():
            recovery.regular(destination)
            recovery.require(destination.read_bytes() == data, 'Retained acceptance differs')
        else:
            with open(destination, 'xb') as stream:
                stream.write(data)
                stream.flush()
                os.fsync(stream.fileno())
        recovery.require(recovery.digest(destination) == request['sha256'], 'Acceptance write mismatch')
        return {'state': 'acceptance-retained', 'sha256': recovery.digest(destination)}
    if action == 'read-acceptance':
        destination = safe_run(request['runId']) / 'acceptance.json'
        recovery.regular(destination)
        return {'state': 'acceptance-readback', 'sha256': recovery.digest(destination)}
    raise ValueError('Unsupported release action')


def main(request):
    # An existing root-owned directory is the lock inode. Observation creates no
    # lock file and therefore remains mutation-free. All driver writes serialize.
    directory = Path(RECEIPT).parent
    recovery.require(stat_private(directory), 'Protected release directory required')
    descriptor = os.open(directory, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        readonly = request['action'] in ['observe', 'status', 'qualification-observation', 'read-acceptance']
        fcntl.flock(descriptor, (fcntl.LOCK_SH if readonly else fcntl.LOCK_EX) | fcntl.LOCK_NB)
        started = time.monotonic()
        result = dispatch(request)
        return {**result, 'durationMs': round((time.monotonic() - started) * 1000)}
    finally:
        os.close(descriptor)


def stat_private(directory):
    info = directory.stat()
    return not directory.is_symlink() and info.st_uid == 0 and info.st_mode & 0o777 == 0o700
