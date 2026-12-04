import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import test from 'node:test';

// Explicit Docker regression for host collector changes. The operator supplies
// an already available image without declared ports; this test never pulls one.
const image = process.env.MOFACTS_METADATA_TEST_IMAGE;
const docker = args => execFileSync('docker', ['--context', 'default', ...args], {
  encoding: 'utf8', timeout: 30000, maxBuffer: 65536,
});
for (const declared of [false, true]) {
  test(`Docker inventory preserves ${declared ? 'declared' : 'absent'} optional ports`, t => {
    assert.ok(image, 'MOFACTS_METADATA_TEST_IMAGE must name an available image without exposed ports');
    const configuration = JSON.parse(docker(['image', 'inspect', '--format', '{{json .Config}}', image]));
    assert.ok(!configuration.ExposedPorts || !Object.keys(configuration.ExposedPorts).length);
    const id = docker(['create', '--network', 'none', '--label', 'com.docker.compose.service=metadata-fixture',
      ...(declared ? ['--expose', '8932/tcp'] : []), image, 'true']).trim();
    assert.match(id, /^[a-f0-9]{64}$/);
    t.after(() => docker(['container', 'rm', id]));
    for (const name of ['host-observations.sh', 'host-exposure-audit.sh']) {
      const source = fs.readFileSync(new URL('../' + name, import.meta.url), 'utf8');
      const format = source.match(/(?:inspect_)?format='(\{"id":[^\n]+)'/)[1];
      const observed = JSON.parse(docker(['container', 'inspect', '--format', format, id]));
      assert.equal(observed.id, id);
      assert.equal(observed.service, 'metadata-fixture');
      assert.deepEqual(observed.exposedPorts, declared ? { '8932/tcp': {} } : null);
      assert.deepEqual(Object.keys(observed).sort(), ['bindings', 'exposedPorts', 'id', 'imageTitle', 'networkPorts', 'service']);
    }
  });
}
