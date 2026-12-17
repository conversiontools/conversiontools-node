/**
 * A failed task, driven through the real client over a stubbed fetch: the API
 * answers a failed task's status with 200 and `error` set, which the HTTP
 * layer used to reject as a failed request. That dropped the converter's
 * explanation (`conversionResult.message`) and left the Task stale.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConversionToolsClient } from '../src/client';
import { ConversionError, ConversionToolsError } from '../src/utils/errors';

const TASK_ID = 'e46bfdeba3284e1faa89f4de5eccff7e';
const FILE_ID = 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4';
const PLAN_LIMIT =
  'This conversion is not in your plan. See the plans at https://conversiontools.io/pricing.';

const json = (body: unknown): Response =>
  new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });

const failedStatus = (conversionResult: unknown) => ({
  error: 'CONVERSION_NOT_ALLOWED',
  type: 'convert.xml_to_excel',
  status: 'ERROR',
  file_id: null,
  conversionProgress: 0,
  conversionResult,
});

const newClient = () =>
  new ConversionToolsClient({ apiToken: 'token', retries: 1, pollingInterval: 1, maxPollingInterval: 1 });

describe('a failed task', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads with getTask, with its code and the converter explanation', async () => {
    fetchMock.mockResolvedValue(json(failedStatus({ message: PLAN_LIMIT })));

    const task = await newClient().getTask(TASK_ID);

    expect(task.status).toBe('ERROR');
    expect(task.error).toBe('CONVERSION_NOT_ALLOWED');
    expect(task.message).toBe(PLAN_LIMIT);
  });

  it('makes wait() reject with a ConversionError carrying the explanation', async () => {
    fetchMock.mockResolvedValueOnce(json({ error: null, task_id: TASK_ID }));
    fetchMock.mockResolvedValue(json(failedStatus({ message: PLAN_LIMIT })));

    const client = newClient();
    const task = await client.createTask({ type: 'convert.xml_to_excel', options: { file_id: FILE_ID } });
    const failure = await task.wait().catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(ConversionError);
    expect(failure).toMatchObject({ message: PLAN_LIMIT, taskId: TASK_ID, taskError: 'CONVERSION_NOT_ALLOWED' });
    expect(task.status).toBe('ERROR');
    expect(task.message).toBe(PLAN_LIMIT);
  });

  it('falls back to the code when the converter gave no explanation', async () => {
    fetchMock.mockResolvedValueOnce(json({ error: null, task_id: TASK_ID }));
    fetchMock.mockResolvedValue(json(failedStatus(null)));

    const task = await newClient().createTask({ type: 'convert.xml_to_excel', options: { file_id: FILE_ID } });

    await expect(task.wait()).rejects.toMatchObject({ message: 'CONVERSION_NOT_ALLOWED', taskError: 'CONVERSION_NOT_ALLOWED' });
    expect(task.message).toBeNull();
  });

  it('still rejects other requests whose body carries an error', async () => {
    fetchMock.mockResolvedValue(json({ error: 'File not found' }));

    const failure = await newClient().files.getInfo(FILE_ID).catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(ConversionToolsError);
    expect(failure).not.toBeInstanceOf(ConversionError);
    expect(failure).toMatchObject({ message: 'File not found', code: 'API_ERROR' });
  });
});
