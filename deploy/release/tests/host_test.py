import sys
import tempfile
from pathlib import Path
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).parents[1]))
import host
import recovery


class HostBoundaryTests(unittest.TestCase):
    def test_production_inventory_rejects_extra_or_unowned_containers(self):
        for identifiers in ['one\ntwo\nthree', 'one\ntwo\nthree\nfour\nfive']:
            with patch.object(host, 'command', return_value=identifiers):
                with self.assertRaises(ValueError):
                    host.inventory('production')
        with patch.object(host, 'command', return_value='one\ntwo\nthree\nfour'), patch.object(host, 'inspect', return_value={'project': 'unowned'}):
            with self.assertRaises(ValueError):
                host.inventory('production')

    def test_data_restore_rejects_possible_new_learner_writes_before_commands(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            source = root / 'settings'
            source.write_text('synthetic configuration')
            directory = root / 'recovery'
            saved = recovery.capture([{'path': str(source), 'required': True}], directory, 0)
            recovery.write_json(directory / 'mongodb-data.json', {'synthetic': True})
            recovery.write_json(directory / 'writes-resumed.json', {'state': 'application-start-requested'})
            with patch.object(host, 'safe_run', return_value=directory), patch.object(host, 'command') as execute:
                with self.assertRaisesRegex(ValueError, 'New writes may exist'):
                    host.restore({'target': 'staging2', 'runId': 'synthetic', 'recoverySha256': saved['manifestSha256']})
                execute.assert_not_called()
            self.assertEqual(source.read_text(), 'synthetic configuration')

    def test_mutation_failure_attempts_owned_recovery_but_never_claims_success(self):
        with tempfile.TemporaryDirectory() as temporary:
            directory = Path(temporary)
            recovery.write_json(directory / 'mutation-started.json', {'changedServices': ['mofacts']})
            with patch.object(host.os, 'geteuid', return_value=0), patch.object(host, 'safe_run', return_value=directory), patch.object(host, 'apply', side_effect=ValueError('synthetic failure')), patch.object(host, 'restore') as restore:
                with self.assertRaisesRegex(ValueError, 'synthetic failure'):
                    host.dispatch({'target': 'staging2', 'runId': 'synthetic', 'action': 'apply'})
                restore.assert_called_once()
            self.assertTrue((directory / 'failed.json').exists())


if __name__ == '__main__':
    unittest.main()
