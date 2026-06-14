/**
 * Creates a navigator.geolocation mock.
 * @param {{ latitude: number, longitude: number }|Error} result
 */
export function createGeolocationMock(result) {
  return {
    getCurrentPosition: vi.fn((success, error) => {
      if (result instanceof Error) {
        error({ code: 1, message: result.message });
      } else {
        success({ coords: { latitude: result.latitude, longitude: result.longitude } });
      }
    }),
  };
}
