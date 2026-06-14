/**
 * Creates a fetch mock that returns the given JSON body.
 * @param {object|Error} result
 * @param {number} [status=200]
 */
export function createFetchMock(result, status = 200) {
  if (result instanceof Error) {
    return vi.fn().mockRejectedValue(result);
  }
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => result,
  });
}
