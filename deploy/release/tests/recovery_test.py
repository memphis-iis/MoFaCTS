import importlib.util
import json
import os
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('recovery', Path(__file__).parents[1] / 'recovery.py')
recovery = importlib.util.module_from_spec(spec)
spec.loader.exec_module(recovery)


class RecoveryTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.root = Path(self.temporary.name).resolve()
        self.source = self.root / 'settings.json'
        self.source.write_text('synthetic original')
        os.chmod(self.source, 0o640)
        self.backup = self.root / 'recovery'
        self.paths = [{'path': str(self.source), 'required': True},
                      {'path': str(self.root / 'new.conf'), 'required': False}]

    def tearDown(self):
        self.temporary.cleanup()

    def test_actual_capture_restore_and_absent_file(self):
        result = recovery.capture(self.paths, self.backup, 0)
        self.source.write_text('synthetic changed')
        (self.root / 'new.conf').write_text('new configuration')
        recovery.restore(self.backup, result['manifestSha256'], True)
        self.assertEqual(self.source.read_text(), 'synthetic original')
        self.assertEqual(self.source.stat().st_mode & 0o777, 0o640)
        self.assertFalse((self.root / 'new.conf').exists())
        self.assertEqual(len(list(self.backup.glob('replaced-*'))), 1)

    def test_corrupt_archive_fails_before_any_restore(self):
        result = recovery.capture(self.paths, self.backup, 0)
        self.source.write_text('changed')
        (self.backup / 'files/0').write_text('corrupt')
        with self.assertRaises(ValueError):
            recovery.restore(self.backup, result['manifestSha256'], True)
        self.assertEqual(self.source.read_text(), 'changed')

    def test_requires_explicit_stopped_writers(self):
        result = recovery.capture(self.paths, self.backup, 0)
        with self.assertRaises(ValueError):
            recovery.restore(self.backup, result['manifestSha256'])

    def test_rejects_links_duplicate_paths_missing_required_and_space(self):
        for paths in [self.paths + [self.paths[0]], [{'path': str(self.root / 'missing'), 'required': True}]]:
            with self.assertRaises((ValueError, OSError)):
                recovery.capture(paths, self.backup, 0)
            self.assertFalse(self.backup.exists())
        with self.assertRaises(ValueError):
            recovery.capture(self.paths, self.backup, 2**63)
        linked = self.root / 'link'
        linked.symlink_to(self.source)
        with self.assertRaises(ValueError):
            recovery.capture([{'path': str(linked), 'required': True}], self.backup, 0)


if __name__ == '__main__':
    unittest.main()
