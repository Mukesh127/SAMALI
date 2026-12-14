interface ImportMetaEnv {
  /** Base URL of the SAMALI API. Leave unset to use the mock sign-in during development. */
  readonly VITE_API_BASE_URL?: string
  /** Parichay (NIC SSO) authorisation URL that users are redirected to. */
  readonly VITE_PARICHAY_LOGIN_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
