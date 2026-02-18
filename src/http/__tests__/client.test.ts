import { AxiosHttpClient } from '../client';
import { ErrorCode } from '../../types/errors';

describe('AxiosHttpClient', () => {
  describe('setAuthToken', () => {
    it('should be defined', () => {
      const client = new AxiosHttpClient('https://test.api.com');
      expect(client.setAuthToken).toBeDefined();
      expect(typeof client.setAuthToken).toBe('function');
    });
  });
});
