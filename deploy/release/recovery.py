#!/usr/bin/env python3
"""Private, exact-file recovery for the maintained release driver.

No shell execution, credential output, database copying or implicit restoration.
Persistent-service data recovery is separately owned by the service operation.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import stat
import tempfile


def require(condition, message):
    if not condition:
        raise ValueError(message)


def regular(file, missing=False):
    file = Path(file)
    require(file.is_absolute() and '..' not in file.parts, 'Absolute normalized path required')
    for parent in reversed(file.parents):
        require(not parent.is_symlink() and parent.is_dir(), 'Unsafe parent directory')
    if missing and not file.exists() and not file.is_symlink():
        return None
    info = file.lstat()
    require(stat.S_ISREG(info.st_mode) and info.st_nlink == 1, 'Expected an unlinked regular file')
    return info


def digest(file):
    result = hashlib.sha256()
    with open(file, 'rb') as stream:
        for data in iter(lambda: stream.read(1024 * 1024), b''):
            result.update(data)
    return result.hexdigest()


def write_json(file, value):
    with open(file, 'x', encoding='utf-8') as stream:
        json.dump(value, stream, sort_keys=True, separators=(',', ':'))
        stream.write('\n')
        stream.flush()
        os.fsync(stream.fileno())


def checked_paths(paths):
    require(isinstance(paths, list) and 0 < len(paths) <= 512, 'Invalid destination inventory')
    seen = set()
    for row in paths:
        require(isinstance(row, dict) and set(row) == {'path', 'required'}, 'Invalid destination entry')
        require(isinstance(row['required'], bool) and isinstance(row['path'], str), 'Invalid destination values')
        require(row['path'] not in seen, 'Duplicate destination')
        seen.add(row['path'])
        regular(row['path'], missing=not row['required'])
    return paths


def capture(paths, destination, reserve_bytes=1073741824):
    paths = checked_paths(paths)
    destination = Path(destination)
    require(destination.is_absolute() and not destination.exists(), 'Recovery directory must be new')
    regular(destination.parent / '.path-probe', missing=True)
    require(isinstance(reserve_bytes, int) and reserve_bytes >= 0, 'Invalid disk reserve')
    require(all(destination != Path(row['path']) and destination not in Path(row['path']).parents
                for row in paths), 'Recovery cannot contain its source')
    size = sum(Path(row['path']).stat().st_size for row in paths if Path(row['path']).exists())
    require(shutil.disk_usage(destination.parent).free > size * 2 + reserve_bytes, 'Insufficient recovery space')
    destination.mkdir(mode=0o700)
    (destination / 'files').mkdir(mode=0o700)
    rows = []
    for index, selected in enumerate(paths):
        source = Path(selected['path'])
        before = regular(source, missing=not selected['required'])
        row = {'path': str(source), 'present': before is not None}
        if before:
            saved = destination / 'files' / str(index)
            shutil.copy2(source, saved, follow_symlinks=False)
            os.chmod(saved, 0o600)
            after = regular(source)
            require((before.st_ino, before.st_dev, before.st_mtime_ns, before.st_ctime_ns, before.st_size)
                    == (after.st_ino, after.st_dev, after.st_mtime_ns, after.st_ctime_ns, after.st_size),
                    'Destination changed during capture')
            require(digest(source) == digest(saved), 'Recovery copy mismatch')
            row.update(file=f'files/{index}', sha256=digest(saved), mode=stat.S_IMODE(before.st_mode),
                       uid=before.st_uid, gid=before.st_gid, size=before.st_size)
        rows.append(row)
    write_json(destination / 'manifest.json', {'schema': 'MoFaCTSFileRecoveryV1', 'files': rows})
    result = digest(destination / 'manifest.json')
    verify(destination, result)
    return {'state': 'recovery-verified', 'manifestSha256': result, 'files': len(rows)}


def verify(directory, expected):
    directory = Path(directory)
    info = directory.lstat()
    require(stat.S_ISDIR(info.st_mode) and stat.S_IMODE(info.st_mode) == 0o700
            and info.st_uid == os.geteuid(), 'Recovery directory must be private and owned')
    regular(directory / 'manifest.json')
    require(len(expected) == 64 and digest(directory / 'manifest.json') == expected, 'Recovery manifest mismatch')
    data = json.loads((directory / 'manifest.json').read_text())
    require(set(data) == {'schema', 'files'} and data['schema'] == 'MoFaCTSFileRecoveryV1', 'Invalid recovery manifest')
    require(isinstance(data['files'], list) and 0 < len(data['files']) <= 512, 'Invalid recovery files')
    seen = set()
    for index, row in enumerate(data['files']):
        require(row['path'] not in seen, 'Duplicate recovery destination')
        seen.add(row['path'])
        regular(row['path'], missing=True)
        if row['present']:
            require(row['file'] == f'files/{index}', 'Invalid recovery payload path')
            saved = directory / row['file']
            info = regular(saved)
            require(info.st_size == row['size'] and digest(saved) == row['sha256'], 'Corrupt recovery payload')
            require(stat.S_IMODE(info.st_mode) == 0o600, 'Recovery payload is not private')
    return data


def restore(directory, expected, writers_stopped=False):
    require(writers_stopped, 'Stop affected writers explicitly before restoration')
    directory = Path(directory)
    data = verify(directory, expected)  # Validate the complete unit before any overwrite.
    preserved = Path(tempfile.mkdtemp(prefix='replaced-', dir=directory))
    for index, row in enumerate(data['files']):
        destination = Path(row['path'])
        if destination.exists():
            shutil.copy2(destination, preserved / str(index), follow_symlinks=False)
            os.chmod(preserved / str(index), 0o600)
        if not row['present']:
            if destination.exists():
                destination.unlink()
            continue
        descriptor, temporary = tempfile.mkstemp(prefix='.mofacts-restore-', dir=destination.parent)
        os.close(descriptor)
        try:
            shutil.copy2(directory / row['file'], temporary, follow_symlinks=False)
            os.chown(temporary, row['uid'], row['gid'])
            os.chmod(temporary, row['mode'])
            os.replace(temporary, destination)
        finally:
            if os.path.exists(temporary):
                os.unlink(temporary)
        info = regular(destination)
        require(digest(destination) == row['sha256'] and stat.S_IMODE(info.st_mode) == row['mode']
                and info.st_uid == row['uid'] and info.st_gid == row['gid'], 'Restoration verification failed')
    return {'state': 'configuration-restored', 'files': len(data['files'])}


def main():
    os.umask(0o077)
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=['capture', 'verify', 'restore'])
    parser.add_argument('directory')
    parser.add_argument('--paths')
    parser.add_argument('--manifest-sha256')
    parser.add_argument('--writers-stopped', action='store_true')
    args = parser.parse_args()
    if args.action == 'capture':
        regular(args.paths)
        result = capture(json.loads(Path(args.paths).read_text()), args.directory)
    elif args.action == 'restore':
        result = restore(args.directory, args.manifest_sha256, args.writers_stopped)
    else:
        result = {'state': 'recovery-verified', 'files': len(verify(args.directory, args.manifest_sha256)['files'])}
    print(json.dumps(result))


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, TypeError, KeyError):
        raise SystemExit('Recovery validation or operation failed; retain the private recovery unit') from None
