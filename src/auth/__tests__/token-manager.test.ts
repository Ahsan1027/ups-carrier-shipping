import { TokenManager } from '../token-manager';
import { MockHttpClient } from '../../http/mock-client';
import { ErrorCode } from '../../types/errors';

describe('TokenManager', () => {
  let tokenManager: TokenManager;
  let mockHttpClient: MockHttpClient;
  const tokenUrl = 'https://test.ups.com/oauth/token';
  const clientId = 'test-client-id';
  const clientSecret = 'test-client-secret';

  beforeEach(() => {
    mockHttpClient = new MockHttpClient();
    tokenManager = new TokenManager(mockHttpClient, tokenUrl, clientId, clientSecret);
  });

  describe('getToken', () => {
    it('should acquire and cache token', async () => {
      const tokenResponse = {
        access_token: 'test-token-123',
        token_type: 'Bearer',
        expires_in: 3600
      };

      mockHttpClient.mockPost(tokenUrl, { data: tokenResponse });

      const token1 = await tokenManager.getToken();
      const token2 = await tokenManager.getToken();

      expect(token1).toBe('test-token-123');
      expect(token2).toBe('test-token-123');

      const requests = mockHttpClient.getRequestLog();
      const tokenRequests = requests.filter(r => r.url === tokenUrl);
      expect(tokenRequests).toHaveLength(1);
    });

    it('should refresh token when expired', async () => {
      const tokenResponse1 = {
        access_token: 'token-1',
        token_type: 'Bearer',
        expires_in: 1
      };

      const tokenResponse2 = {
        access_token: 'token-2',
        token_type: 'Bearer',
        expires_in: 3600
      };

      mockHttpClient.mockPost(tokenUrl, { data: tokenResponse1 });

      const token1 = await tokenManager.getToken();
      expect(token1).toBe('token-1');

      await new Promise(resolve => setTimeout(resolve, 1100));

      mockHttpClient.clear();
      mockHttpClient.mockPost(tokenUrl, { data: tokenResponse2 });

      const token2 = await tokenManager.getToken();
      expect(token2).toBe('token-2');
    });

    it('should handle authentication errors', async () => {
      mockHttpClient.mockPost(tokenUrl, {
        data: null,
        shouldThrow: true,
        errorCode: ErrorCode.AUTHENTICATION_ERROR,
        status: 401
      });

      await expect(tokenManager.getToken()).rejects.toThrow();
    });

    it('should reject malformed token payloads', async () => {
      mockHttpClient.mockPost(tokenUrl, {
        data: {
          token_type: 'Bearer',
          expires_in: 3600
        } as unknown
      });

      await expect(tokenManager.getToken()).rejects.toMatchObject({
        code: ErrorCode.MALFORMED_RESPONSE
      });
    });

    it('should use correct authentication header', async () => {
      const tokenResponse = {
        access_token: 'test-token',
        token_type: 'Bearer',
        expires_in: 3600
      };

      mockHttpClient.mockPost(tokenUrl, { data: tokenResponse });

      await tokenManager.getToken();

      const requests = mockHttpClient.getRequestLog();
      const tokenRequest = requests.find(r => r.url === tokenUrl);
      expect(tokenRequest?.config?.headers).toMatchObject({
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': expect.stringContaining('Basic')
      });
    });

    it('should handle concurrent token requests', async () => {
      const tokenResponse = {
        access_token: 'test-token',
        token_type: 'Bearer',
        expires_in: 3600
      };

      mockHttpClient.mockPost(tokenUrl, { data: tokenResponse, delay: 100 });

      const [token1, token2, token3] = await Promise.all([
        tokenManager.getToken(),
        tokenManager.getToken(),
        tokenManager.getToken()
      ]);

      expect(token1).toBe('test-token');
      expect(token2).toBe('test-token');
      expect(token3).toBe('test-token');

      const requests = mockHttpClient.getRequestLog();
      const tokenRequests = requests.filter(r => r.url === tokenUrl);
      expect(tokenRequests).toHaveLength(1);
    });
  });

  describe('clearCache', () => {
    it('should clear cached token', async () => {
      const tokenResponse = {
        access_token: 'test-token',
        token_type: 'Bearer',
        expires_in: 3600
      };

      mockHttpClient.mockPost(tokenUrl, { data: tokenResponse });

      await tokenManager.getToken();
      tokenManager.clearCache();

      mockHttpClient.clear();
      mockHttpClient.mockPost(tokenUrl, { data: tokenResponse });

      await tokenManager.getToken();

      const requests = mockHttpClient.getRequestLog();
      expect(requests).toHaveLength(1);
    });
  });
});
