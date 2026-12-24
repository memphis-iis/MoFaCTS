import { expect } from 'chai';

import { shouldLockMultiTdfLaunchToCurrentUnit, shouldResumeLockedMultiTdfUnit } from './lessonLaunchLockPolicy';

describe('lessonLaunchLockPolicy', function() {
  it('distinguishes a completed unit zero from one in progress for every launch path', function() {
    const units = [{ assessmentsession: {} }, { assessmentsession: {} }];
    expect(shouldResumeLockedMultiTdfUnit({ persistedUnitNumber: 0, lastUnitCompleted: 0 }, units)).to.equal(false);
    expect(shouldResumeLockedMultiTdfUnit({ persistedUnitNumber: 0, lastUnitCompleted: null }, units)).to.equal(true);
    expect(shouldResumeLockedMultiTdfUnit({ persistedUnitNumber: 1, lastUnitCompleted: 0 }, units)).to.equal(true);
    expect(shouldResumeLockedMultiTdfUnit({ persistedUnitNumber: null, lastUnitCompleted: null }, units)).to.equal(false);
  });

  it('locks assessment units into the current unit', function() {
    expect(shouldLockMultiTdfLaunchToCurrentUnit({ assessmentsession: {} })).to.equal(true);
  });

  it('locks learning and video units only when display timing is configured', function() {
    expect(shouldLockMultiTdfLaunchToCurrentUnit({
      learningsession: {},
      deliverySettings: { displayMinSeconds: 2 },
    })).to.equal(true);
    expect(shouldLockMultiTdfLaunchToCurrentUnit({
      videosession: {},
      displayMaxSeconds: 5,
    })).to.equal(true);
    expect(shouldLockMultiTdfLaunchToCurrentUnit({ learningsession: {} })).to.equal(false);
    expect(shouldLockMultiTdfLaunchToCurrentUnit({ videosession: {} })).to.equal(false);
  });

  it('does not lock missing units', function() {
    expect(shouldLockMultiTdfLaunchToCurrentUnit(null)).to.equal(false);
  });
});
