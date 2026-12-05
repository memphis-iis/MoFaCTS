"""Real Docker/Compose recovery rehearsal; synthetic volumes only.

Invoked by rehearse.mjs in the existing trusted tooling container. No test flag
or synthetic target is added to the operational driver.
"""
import base64
import hashlib
import json
import os
from pathlib import Path
import secrets
import shutil
import subprocess
import sys
import time

sys.path.insert(0, '/source/deploy/release')
import host
import recovery

root = Path(os.environ['REHEARSAL_ROOT'])
project = os.environ['REHEARSAL_PROJECT']
assert project.startswith('mofacts-release-rehearsal-')
runtime = root / 'runtime'
runtime.mkdir(mode=0o700)
os.umask(0o077)
for directory in ['mongo-init', 'mongodb']:
    shutil.copytree('/source/deploy/' + directory, runtime / directory)
    for file in (runtime / directory).rglob('*'):
        os.chmod(file, 0o755 if file.is_dir() else 0o644)
    os.chmod(runtime / directory, 0o755)
settings = runtime / 'settings.json'
settings.write_text('{"synthetic":true}\n')
key = runtime / 'mongodb-keyfile'
key.write_text(base64.b64encode(secrets.token_bytes(384)).decode() + '\n')
os.chmod(key, 0o400)
env = runtime / '.env'
password = secrets.token_hex(24)
values = {'DOCKER_REGISTRY': 'ppavlikmemphis', 'IMAGE_NAME': 'mofacts-staging2', 'IMAGE_TAG': 'release-74af72b2-20261204T151025Z-meteor362',
          'MONGO_INITDB_ROOT_USERNAME': 'syntheticroot', 'MONGO_INITDB_ROOT_PASSWORD': password,
          'MOFACTS_MONGO_APP_USERNAME': 'syntheticapp', 'MOFACTS_MONGO_APP_PASSWORD': password,
          'MOFACTS_MONGO_APP_DATABASE': 'synthetic', 'MOFACTS_MONGO_REPLICA_SET_NAME': 'synthetic-rs',
          'MOFACTS_MONGO_REPLICA_SET_MEMBER': 'mongodb:27017', 'MOFACTS_REDIS_PASSWORD': password,
          'MONGO_REPLICA_SET_KEYFILE_HOST_PATH': str(key), 'METEOR_SETTINGS_HOST_PATH': str(settings),
          'ROOT_URL': 'http://127.0.0.1:3000', 'MONGO_URL': 'mongodb://synthetic:synthetic@mongodb/synthetic',
          'MOFACTS_ENV_FILE_HOST_PATH': str(env)}
env.write_text(''.join(name + '=' + value + '\n' for name, value in values.items()))
command = host.command
resolved = json.loads(command(['docker', 'compose', '--env-file', str(env), '-f', '/source/deploy/docker-compose.yml', 'config', '--format', 'json']))
resolved.pop('name', None)
for name, service in resolved['services'].items():
    service.pop('container_name', None)
    service.pop('build', None)
    service.pop('ports', None)
    service['restart'] = 'no'
    for mount in service.get('volumes', []):
        if mount['type'] == 'bind' and mount['source'].startswith('/source/deploy/'):
            mount['source'] = str(runtime / Path(mount['source']).name)
    service['healthcheck'] = {**service.get('healthcheck', {}), 'interval': '1s', 'timeout': '10s', 'retries': 60, 'start_period': '1s'} if service.get('healthcheck') else {'disable': True}
resolved['services']['mofacts'].update(image=os.environ['REHEARSAL_APP_IMAGE'],
    entrypoint=['node', '-e', "require('http').createServer((q,r)=>{r.end('synthetic release fixture')}).listen(3000,'0.0.0.0')"],
    volumes=[{'type': 'bind', 'source': str(settings), 'target': '/run/mofacts/settings.json', 'read_only': True}],
    mem_limit='256m', cpus=0.5)
for name in ['mongodb', 'mongodb-replica-init']:
    resolved['services'][name]['image'] = os.environ['REHEARSAL_MONGO_IMAGE']
    resolved['services'][name]['mem_limit'] = '512m'
    resolved['services'][name]['cpus'] = 0.75
resolved['services']['redis'].update(image=os.environ['REHEARSAL_REDIS_IMAGE'], mem_limit='128m', cpus=0.25)
resolved['volumes'] = {name: {'external': True, 'name': project + '_' + name} for name in ['data', 'redis-data']}
resolved['networks'] = {'mofacts': {'internal': True}}
compose_file = runtime / 'compose.json'
compose_file.write_text(json.dumps(resolved))
protected = root / 'protected'
protected.mkdir(mode=0o700)
host.IMAGE_FILE = str(protected / 'images.compose.json')
host.RECEIPT = str(protected / 'release-receipt.json')
Path(host.RECEIPT).write_text('{"synthetic":true}\n')
host.TARGETS['staging2'] = {'directory': str(runtime), 'project': project, 'envFile': str(env), 'composeFiles': ['compose.json']}
host.safe_run = lambda run: root / ('recovery-' + run)

# All image selection is still immutable. The rehearsal intentionally performs
# no registry operation: every pull request is checked against an existing image.
def local_command(args, timeout=180, input_bytes=None):
    if args[:2] == ['docker', 'pull']:
        return command(['docker', 'image', 'inspect', '--format', '{{.Id}}', args[2]], timeout)
    return command(args, timeout, input_bytes)
host.command = local_command

def mongo(script):
    identifier = command(host.compose('staging2', 'ps', '-q', 'mongodb'))
    prefix = "const e=process.env;const c=new Mongo('mongodb://127.0.0.1:27017');if(c.getDB('admin').auth(e.MONGO_INITDB_ROOT_USERNAME,e.MONGO_INITDB_ROOT_PASSWORD).ok!==1)throw Error('Synthetic database authentication failed');const d=c.getDB('synthetic');"
    return command(['docker', 'exec', identifier, 'mongosh', '--quiet', '--nodb', '--eval', prefix + script])

def redis(*args):
    identifier = command(host.compose('staging2', 'ps', '-q', 'redis'))
    return command(['docker', 'exec', identifier, 'sh', '-c', 'REDISCLI_AUTH="$MOFACTS_REDIS_PASSWORD" redis-cli --no-auth-warning "$@"', 'fixture', *args])

results = []
try:
    command(host.compose('staging2', 'up', '-d', '--no-build', '--pull', 'never', '--wait', '--wait-timeout', '180'), timeout=210)
    initializer = command(host.compose('staging2', 'ps', '-aq', 'mongodb-replica-init'))
    assert command(['docker', 'wait', initializer]) == '0'
    before = host.observed('staging2', [])
    assert before['appHealthy']
    mongo("d.releaseFixture.insertOne({_id:'synthetic',value:'original'});print('written');")
    assert redis('SET', 'release-fixture', 'original') == 'OK'
    images = []
    for name, service in resolved['services'].items():
        native = next(row['engineImageReference'] for row in before['services'] if row['service'].endswith('/' + name))
        digest = service['image'].split('@')[1]
        images.append({'service': project + '/' + name, 'image': service['image'], 'publishedImage': {'digest': digest, 'configDigest': native}})
    for run, changed in [('application', ['mofacts']), ('persistent', ['mongodb', 'mongodb-replica-init', 'redis'])]:
        original_settings = settings.read_bytes()
        original_mode = settings.stat().st_mode & 0o777
        changes = [(settings, b'{"synthetic":"candidate"}\n', '0600', False),
                   (runtime / 'new-runtime.conf', b'synthetic candidate input\n', '0644', True)] if run == 'application' else []
        updates = [{'destination': str(file), 'sha256': hashlib.sha256(content).hexdigest(), 'mode': mode,
                    'newFile': new, 'contentBase64': base64.b64encode(content).decode()} for file, content, mode, new in changes]
        live = host.observed('staging2', updates)
        request = {'action': 'capture', 'target': 'staging2', 'runId': run, 'updates': updates, 'fingerprint': live['fingerprint']}
        capture = host.main(request)
        original_write = recovery.write_json
        def injected_write(file, value):
            if Path(file).name == 'writes-resumed.json':
                if run == 'persistent':
                    mongo("d.releaseFixture.updateOne({_id:'synthetic'},{$set:{value:'candidate'}});print('written');")
                    redis('SET', 'release-fixture', 'candidate')
                raise ValueError('Intentional pre-resumption rehearsal failure')
            return original_write(file, value)
        recovery.write_json = injected_write
        try:
            host.main({**request, 'action': 'apply', 'services': images, 'changedServices': changed,
                       'recoverySha256': capture['manifestSha256']})
            raise AssertionError('Failure injection was not reached')
        except ValueError as error:
            assert str(error) == 'Intentional pre-resumption rehearsal failure', str(error)
        finally:
            recovery.write_json = original_write
        assert (host.safe_run(run) / 'restored.json').exists()
        assert mongo("print(d.releaseFixture.findOne({_id:'synthetic'}).value)") == 'original'
        assert redis('GET', 'release-fixture') == 'original'
        assert not Path(host.IMAGE_FILE).exists()
        assert settings.read_bytes() == original_settings and settings.stat().st_mode & 0o777 == original_mode
        assert not (runtime / 'new-runtime.conf').exists()
        assert host.observed('staging2', [])['appHealthy']
        results.append({'scenario': run + '-failure-and-recovery', 'status': 'PASS'})
    original_compose = compose_file.read_bytes()
    failed_configuration = json.loads(original_compose)
    failed_configuration['services']['mofacts']['entrypoint'] = ['node', '-e', 'process.exit(7)']
    content = json.dumps(failed_configuration).encode()
    updates = [{'destination': str(compose_file), 'sha256': hashlib.sha256(content).hexdigest(), 'mode': '0600',
                'contentBase64': base64.b64encode(content).decode()}]
    live = host.observed('staging2', updates)
    request = {'target': 'staging2', 'runId': 'startup-failure', 'updates': updates, 'fingerprint': live['fingerprint']}
    capture = host.main({**request, 'action': 'capture'})
    try:
        host.main({**request, 'action': 'apply', 'services': images, 'changedServices': ['mofacts'], 'recoverySha256': capture['manifestSha256']})
        raise AssertionError('Failed application startup was accepted')
    except ValueError as error:
        assert 'Host command failed' in str(error), str(error)
    assert compose_file.read_bytes() == original_compose
    assert host.observed('staging2', [])['appHealthy']
    results.append({'scenario': 'failed-application-startup-restores-complete-unit', 'status': 'PASS'})
    live = host.observed('staging2', [])
    request = {'target': 'staging2', 'runId': 'success', 'updates': [], 'fingerprint': live['fingerprint']}
    capture = host.main({**request, 'action': 'capture'})
    applied = host.main({**request, 'action': 'apply', 'services': images, 'changedServices': ['mongodb', 'mongodb-replica-init', 'redis'], 'recoverySha256': capture['manifestSha256']})
    assert applied['appHealthy']
    mongo("d.releaseFixture.updateOne({_id:'synthetic'},{$set:{value:'new-write'}});print('written');")
    try:
        host.main({**request, 'action': 'restore', 'recoverySha256': capture['manifestSha256']})
        raise AssertionError('New write protection was not enforced')
    except ValueError as error:
        assert 'New writes may exist' in str(error)
    assert mongo("print(d.releaseFixture.findOne({_id:'synthetic'}).value)") == 'new-write'
    results.append({'scenario': 'successful-replacement-and-new-write-protection', 'status': 'PASS'})
    status = host.main({**request, 'action': 'status'})
    assert status['technicalFingerprint'] == status['observation']['fingerprint']
    results.append({'scenario': 'completed-stage-observation-after-interruption', 'status': 'PASS'})
    recovery.write_json(root / 'result.json', {'state': 'synthetic-release-rehearsal-passed', 'scenarios': results})
except Exception as error:
    recovery.write_json(root / 'result.json', {'state': 'synthetic-release-rehearsal-failed', 'completed': results,
                                             'errorType': type(error).__name__, 'reason': str(error) if isinstance(error, (ValueError, AssertionError)) else 'fixture operation unavailable'})
    raise SystemExit(1) from None
