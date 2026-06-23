export type Network = 'ethereum' | 'polygon' | 'arbitrum';
export type TokenStandard = 'ERC20' | 'ERC721' | 'ERC1155';

export interface OperationResponse {
  operation_id: string;
  status: string;
  message: string;
}

// ── Token endpoints ────────────────────────────────────────────────────────────

export interface DeployTokenRequest {
  standard: TokenStandard;
  network: Network;
  name?: string;
  symbol?: string;
  decimals?: number;
  supply?: number;
  owner_address: string;
  metadata_uri?: string;
  idempotency_key?: string;
}

export interface MintRequest {
  network: Network;
  standard: TokenStandard;
  to: string;
  amount?: string;
  idempotency_key?: string;
}

export interface BurnRequest {
  network: Network;
  standard: TokenStandard;
  from: string;
  amount?: string;
  idempotency_key?: string;
}

export interface PauseRequest {
  network: Network;
  standard: TokenStandard;
  idempotency_key?: string;
}

export interface TransferRequest {
  network: Network;
  standard: TokenStandard;
  to: string;
  amount?: string;
  idempotency_key?: string;
}

// ── User endpoints ─────────────────────────────────────────────────────────────

export interface CreateUserRequest {
  external_id: string;
  email?: string;
  network: Network;
  idempotency_key?: string;
}

export interface CreateUserResponse {
  operation_id: string;
  external_id: string;
  status: string;
}

export interface AddFiatBalanceRequest {
  amount: number;
  currency: string;
  idempotency_key?: string;
}

export interface AddTokenBalanceRequest {
  network: Network;
  contract_address: string;
  amount: string;
  idempotency_key?: string;
}

export interface BalanceOperationResponse {
  operation_id: string;
  external_id: string;
  status: string;
}

// ── SDK config ─────────────────────────────────────────────────────────────────

export interface CaasClientOptions {
  clientId: string;
  clientSecret: string;
  baseUrl?: string;
  /** API salt for X-Signature computation. If omitted, signature header is not sent. */
  apiSalt?: string;
}
