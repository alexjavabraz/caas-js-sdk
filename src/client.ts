import { computeSignature } from './signature';
import type {
  AddFiatBalanceRequest,
  AddTokenBalanceRequest,
  BalanceOperationResponse,
  BurnRequest,
  CaasClientOptions,
  CreateUserRequest,
  CreateUserResponse,
  DeployTokenRequest,
  MintRequest,
  OperationResponse,
  PauseRequest,
  TransferRequest,
} from './types';

const DEFAULT_BASE_URL = 'https://caas.tokeniza.online';
const TOKEN_EXPIRY_BUFFER_MS = 60_000; // renew 1 min before expiry

export class CaasClient {
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly baseUrl: string;
  private readonly apiSalt: string | undefined;

  private accessToken: string | null = null;
  private tokenExpiresAt = 0;

  constructor(opts: CaasClientOptions) {
    this.clientId     = opts.clientId;
    this.clientSecret = opts.clientSecret;
    this.baseUrl      = (opts.baseUrl ?? DEFAULT_BASE_URL).replace(/\/$/, '');
    this.apiSalt      = opts.apiSalt;
  }

  // ── Auth ───────────────────────────────────────────────────────────────────

  private async ensureToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiresAt) {
      return this.accessToken;
    }

    const res = await this.rawPost<{ access_token: string; expires_in: number }>(
      '/v1/auth/token',
      { client_id: this.clientId, client_secret: this.clientSecret, grant_type: 'client_credentials' },
      { skipAuth: true, skipSignature: true },
    );

    this.accessToken   = res.access_token;
    this.tokenExpiresAt = Date.now() + res.expires_in * 1_000 - TOKEN_EXPIRY_BUFFER_MS;
    return this.accessToken;
  }

  // ── Internal HTTP helpers ──────────────────────────────────────────────────

  private async rawPost<T>(
    path: string,
    body: unknown,
    opts: { skipAuth?: boolean; skipSignature?: boolean } = {},
  ): Promise<T> {
    const bodyJson = JSON.stringify(body);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };

    if (!opts.skipAuth) {
      headers['Authorization'] = `Bearer ${await this.ensureToken()}`;
    }

    if (!opts.skipSignature && this.apiSalt) {
      headers['X-Signature'] = computeSignature(this.apiSalt, bodyJson);
    }

    const resp = await fetch(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers,
      body: bodyJson,
    });

    if (!resp.ok) {
      const err = await resp.json().catch(() => ({})) as Record<string, unknown>;
      const msg = (err['error'] as Record<string, string> | undefined)?.['message'] ?? resp.statusText;
      throw new CaasApiError(resp.status, msg, err);
    }

    return resp.json() as Promise<T>;
  }

  // ── Tokens ─────────────────────────────────────────────────────────────────

  async deployToken(request: DeployTokenRequest): Promise<OperationResponse> {
    return this.rawPost('/v1/tokens', request);
  }

  async mintToken(address: string, request: MintRequest): Promise<OperationResponse> {
    return this.rawPost(`/v1/tokens/${encodeURIComponent(address)}/mint`, request);
  }

  async burnToken(address: string, request: BurnRequest): Promise<OperationResponse> {
    return this.rawPost(`/v1/tokens/${encodeURIComponent(address)}/burn`, request);
  }

  async pauseToken(address: string, request: PauseRequest): Promise<OperationResponse> {
    return this.rawPost(`/v1/tokens/${encodeURIComponent(address)}/pause`, request);
  }

  async unpauseToken(address: string, request: PauseRequest): Promise<OperationResponse> {
    return this.rawPost(`/v1/tokens/${encodeURIComponent(address)}/unpause`, request);
  }

  async transferToken(address: string, request: TransferRequest): Promise<OperationResponse> {
    return this.rawPost(`/v1/tokens/${encodeURIComponent(address)}/transfer`, request);
  }

  // ── Users ──────────────────────────────────────────────────────────────────

  async createUser(request: CreateUserRequest): Promise<CreateUserResponse> {
    return this.rawPost('/v1/users', request);
  }

  async addFiatBalance(externalId: string, request: AddFiatBalanceRequest): Promise<BalanceOperationResponse> {
    return this.rawPost(`/v1/users/${encodeURIComponent(externalId)}/fiat-balance`, request);
  }

  async addTokenBalance(externalId: string, request: AddTokenBalanceRequest): Promise<BalanceOperationResponse> {
    return this.rawPost(`/v1/users/${encodeURIComponent(externalId)}/token-balance`, request);
  }
}

export class CaasApiError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly body: unknown,
  ) {
    super(`CaaS API error ${statusCode}: ${message}`);
    this.name = 'CaasApiError';
  }
}
