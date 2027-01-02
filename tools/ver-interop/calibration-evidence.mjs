import assert from 'node:assert/strict';

function tileByRole(trace, role) {
  const tile = trace.tiles.find(
    (candidate) => candidate.cid === trace.roleIndex[role]
  );
  assert.ok(tile, 'Missing exact source role: ' + role);
  return tile;
}

const declaredUnit = () => ({ label: 'units', physicalUnit: null });

function measurement(
  trace,
  phase,
  measured,
  reference,
  signal,
  evaluationSummary
) {
  const observation = tileByRole(trace, phase + 'Observation');
  const toolCall = tileByRole(trace, phase + 'ToolCall');
  const evaluation = tileByRole(trace, phase + 'Evaluation');
  assert.equal(observation.payload.signal, signal);
  assert.equal(toolCall.payload.tool, 'fixture.sensor.read');
  assert.deepEqual(toolCall.payload.args, { reference, sensor: 'sensor-A' });
  assert.equal(evaluation.payload.summary, evaluationSummary);
  return {
    phase,
    observationCid: observation.cid,
    toolCallCid: toolCall.cid,
    evaluationCid: evaluation.cid,
    measuredValue: measured,
    referenceValue: reference,
    computedDifference: measured - reference,
    computedAbsoluteDifference: Math.abs(measured - reference),
    unit: declaredUnit(),
    uncertainty: null,
    evidenceBasis: 'explicit-fixture-transcription',
  };
}

/** Only the two exact, published declarations, not a general prose parser. */
export function transcribeCalibrationEvidence(trace) {
  const measurements = [
    measurement(
      trace,
      'preCalibration',
      112,
      100,
      'Observed value 112 against reference 100 before calibration.',
      'Pre-calibration absolute error is 12 units.'
    ),
    measurement(
      trace,
      'postCalibration',
      100,
      100,
      'Observed value 100 against reference 100 after calibration.',
      'Post-calibration absolute error is 0 units; the local correction resolved the recorded offset in this fixture.'
    ),
  ];
  const action = tileByRole(trace, 'calibrationAction');
  const toolCall = tileByRole(trace, 'calibrationToolCall');
  const observation = tileByRole(trace, 'calibrationObservation');
  const evaluation = tileByRole(trace, 'calibrationEvaluation');
  assert.equal(
    action.payload.intent,
    'Apply a deterministic -12 unit calibration offset.'
  );
  assert.equal(toolCall.payload.tool, 'fixture.sensor.calibrate');
  assert.deepEqual(toolCall.payload.args, { offset: -12, sensor: 'sensor-A' });
  assert.equal(
    observation.payload.signal,
    'Calibration offset -12 applied successfully.'
  );
  assert.equal(
    evaluation.payload.summary,
    'Calibration action completed and is available for follow-up measurement.'
  );
  return {
    measurements,
    correction: {
      actionCid: action.cid,
      toolCallCid: toolCall.cid,
      observationCid: observation.cid,
      evaluationCid: evaluation.cid,
      declaredOffset: toolCall.payload.args.offset,
      declaredApplication: 'applied-in-constructed-fixture',
      unit: declaredUnit(),
      uncertainty: null,
      evidenceBasis: 'explicit-fixture-transcription',
    },
  };
}
