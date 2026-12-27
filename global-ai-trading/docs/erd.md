# مخطط قاعدة البيانات

يُولَّد هذا الملف من `apps/api/prisma/schema.prisma` بالأمر `node scripts/erd.mjs`. عدد الجداول: 70. الجهة الوحيدة المسؤولة عن الترحيلات هي `apps/api/prisma/migrations`.

## الهوية والصلاحيات

```mermaid
erDiagram
  User ||--o{ Session : "user"
  User ||--o{ TrustedDevice : "user"
  User ||--o{ RecoveryCode : "user"
  User ||--o{ WebAuthnCredential : "user"
  User ||--o{ RoleGrant : "user"
  Role ||--o{ RoleGrant : "role"
  User {
    String id PK
    String email UK
    String name
    String passwordHash
    String locale
    Boolean isOwner
    String status
    DateTime lockedUntil
    Int failedLogins
    String totpSecretEnc
    Boolean totpEnabled
    Int totpLastStep
    Json dashboard
    DateTime createdAt
  }
  Session {
    String id PK
    String userId
    String ip
    String userAgent
    String deviceId
    DateTime createdAt
    DateTime lastSeenAt
    DateTime expiresAt
    DateTime stepUpAt
    DateTime revokedAt
    String challenge
  }
  TrustedDevice {
    String id PK
    String userId
    String label
    DateTime createdAt
    DateTime lastSeenAt
    DateTime expiresAt
    DateTime revokedAt
  }
  LoginEvent {
    String id PK
    String userId
    String email
    String ip
    String userAgent
    String result
    DateTime at
  }
  RecoveryCode {
    String id PK
    String userId
    String hash
    DateTime usedAt
  }
  WebAuthnCredential {
    String id PK
    String userId
    Bytes publicKey
    BigInt counter
    String_list transports
    String label
    DateTime createdAt
  }
  Invite {
    String id PK
    String email
    String roleId
    String tokenHash UK
    String createdBy
    DateTime createdAt
    DateTime expiresAt
    DateTime acceptedAt
    DateTime revokedAt
  }
  Role {
    String id PK
    String key UK
    String name
    Boolean system
    String_list permissions
  }
  RoleGrant {
    String id PK
    String userId
    String roleId
    String_list accounts
    String_list markets
    String_list strategies
    String_list agents
    DateTime expiresAt
    String grantedBy
    DateTime createdAt
    DateTime revokedAt
  }
  ServiceIdentity {
    String id PK
    String_list permissions
    DateTime createdAt
    DateTime disabledAt
  }
  Secret {
    String id PK
    String name
    String kind
    TradingEnv env
    String_list allowedServices
    String ciphertext
    Int keyVersion
    Int version
    String hint
    Boolean canTransfer
    String createdBy
    DateTime createdAt
    DateTime rotatedAt
    DateTime lastUsedAt
    DateTime lastTestAt
    String lastTestResult
    DateTime disabledAt
  }
```

## الوسطاء والحسابات والأسواق

```mermaid
erDiagram
  BrokerProfile ||--o{ BrokerConnection : "broker"
  BrokerConnection ||--o{ Account : "connection"
  Exchange ||--o{ Instrument : "exchange"
  Instrument ||--o{ BrokerInstrument : "instrument"
  BrokerProfile {
    String id PK
    String name
    String nameAr
    String adapterKey
    Json facts
    Boolean enabled
    DateTime updatedAt
  }
  BrokerConnection {
    String id PK
    String brokerId
    String name
    TradingEnv env
    String method
    Json config
    String readSecretId
    String tradeSecretId
    String status
    String statusReason
    Json capabilities
    DateTime lastTestAt
    DateTime lastSyncAt
    DateTime createdAt
  }
  Account {
    String id PK
    String connectionId
    TradingEnv env
    String externalId
    String identityHash
    String duplicateOfId
    String name
    String kind
    String baseCurrency
    Boolean readOnly
    Boolean frozen
    String frozenReason
    String tradingHours
    Json feeModel
    DateTime liveEnabledAt
    String liveEnabledBy
    DateTime lastReconciledAt
    Boolean lastReconcileOk
    DateTime createdAt
    DateTime archivedAt
  }
  Portfolio {
    String id PK
    String name
    String_list accountIds
    DateTime createdAt
  }
  Exchange {
    String mic PK
    String code
    String name
    String nameAr
    String country
    String region
    String timezone
    String currency
    String open
    String close
    Json breaks
    Int_list weekend
    Json holidays
    String calendarSource
    DateTime calendarVerifiedAt
    Int settlementDays
    Boolean enabled
  }
  Instrument {
    String id PK
    String mic
    String symbol
    String name
    String nameAr
    String type
    String currency
    String isin
    Decimal lotSize
    Decimal minQty
    Decimal tickSize
    Decimal priceUnit
    Decimal multiplier
    Json spec
    Boolean tradable
    String blockReason
    Float simBase
    String listingGroup
  }
  BrokerInstrument {
    String brokerId
    String instrumentId
    String externalId
  }
  DataSource {
    String id PK
    String name
    String connectionId
    Int priority
    String fallbackId
    Int pollSeconds
    Int maxAgeSeconds
    String subscription
    Boolean enabled
    DateTime lastOkAt
    String lastError
  }
  Quote {
    String instrumentId
    String sourceId
    Decimal price
    Decimal bid
    Decimal ask
    String status
    DateTime at
    DateTime receivedAt
  }
  Bar {
    String instrumentId
    String sourceId
    String timeframe
    DateTime at
    Decimal open
    Decimal high
    Decimal low
    Decimal close
    Decimal adjClose
    Decimal volume
    String license
  }
  NewsItem {
    String id PK
    String source
    String title
    String body
    String url
    String_list symbols
    DateTime publishedAt
    DateTime receivedAt
    Boolean suspicious
    String_list flags
  }
  Watchlist {
    String id PK
    String userId
    String name
    String_list instrumentIds
  }
  PriceAlert {
    String id PK
    String userId
    String instrumentId
    String op
    Decimal price
    DateTime triggeredAt
    DateTime createdAt
  }
  FxRate {
    String base
    String quote
    Decimal rate
    String source
    String status
    DateTime at
  }
  CorporateAction {
    String id PK
    String instrumentId
    String kind
    Decimal ratio
    Decimal amount
    Decimal withholdingPct
    DateTime exDate
    String source
    DateTime appliedAt
  }
```

## الأوامر والدفاتر والمخاطر

```mermaid
erDiagram
  Account ||--o{ CashBalance : "account"
  Account ||--o{ Position : "account"
  Instrument ||--o{ Position : "instrument"
  Account ||--o{ RiskLimits : "account"
  Account ||--o{ Order : "account"
  Instrument ||--o{ Order : "instrument"
  Mandate ||--o{ Order : "mandate"
  Order ||--o{ OrderEvent : "order"
  Order ||--o{ Execution : "order"
  Account {
    String id PK
    String connectionId
    TradingEnv env
    String externalId
    String identityHash
    String duplicateOfId
    String name
    String kind
    String baseCurrency
    Boolean readOnly
    Boolean frozen
    String frozenReason
    String tradingHours
    Json feeModel
    DateTime liveEnabledAt
    String liveEnabledBy
    DateTime lastReconciledAt
    Boolean lastReconcileOk
    DateTime createdAt
    DateTime archivedAt
  }
  Instrument {
    String id PK
    String mic
    String symbol
    String name
    String nameAr
    String type
    String currency
    String isin
    Decimal lotSize
    Decimal minQty
    Decimal tickSize
    Decimal priceUnit
    Decimal multiplier
    Json spec
    Boolean tradable
    String blockReason
    Float simBase
    String listingGroup
  }
  CashBalance {
    String accountId
    String currency
    Decimal total
    Decimal settled
    DateTime updatedAt
  }
  Position {
    String accountId
    String instrumentId
    Decimal qty
    Decimal avgCost
    Decimal avgFx
    Decimal realized
    Decimal realizedFx
    DateTime openedAt
    DateTime updatedAt
  }
  LedgerEntry {
    String id PK
    String accountId
    String kind
    String currency
    Decimal amount
    String instrumentId
    String executionId
    DateTime settlesAt
    Boolean settled
    String note
    DateTime at
    String dedupeKey UK
  }
  EquitySnapshot {
    String id PK
    String accountId
    String currency
    Decimal equity
    Decimal cash
    DateTime at
  }
  OperatingMode {
    String id PK
    String accountId
    String mic
    String strategyId
    String mode
    String updatedBy
    DateTime updatedAt
  }
  Mandate {
    String id PK
    String ownerId
    String ownerName
    String accountId
    String brokerId
    TradingEnv env
    String mic
    String_list instrumentIds
    String strategyVersionId
    String contentHash
    Decimal budget
    Decimal maxOrderValue
    Int maxOrdersPerDay
    String currency
    String_list allowedSides
    String status
    String statusReason
    DateTime approvedAt
    DateTime revokedAt
    String revokedBy
  }
  RiskLimits {
    String accountId PK
    String currency
    String resetTimezone
    Decimal capital
    Decimal maxOrderValue
    Decimal maxPositionValue
    Decimal maxGrossExposure
    Decimal maxConcentrationPct
    Int maxOpenOrders
    Int maxOrdersPerDay
    Decimal maxDailyLoss
    Decimal maxWeeklyLoss
    Decimal maxMonthlyLoss
    Decimal maxDrawdownPct
    Int maxSpreadBps
    Int maxSlippageBps
    String_list allowInstruments
    String_list blockInstruments
    String tradeFrom
    String tradeTo
    Boolean allowShort
    Boolean allowMargin
    Int version
    String approvedBy
    DateTime updatedAt
  }
  RiskReservation {
    String orderId PK
    String accountId
    String instrumentId
    OrderSide side
    Decimal amount
    Decimal qty
    DateTime createdAt
  }
  Order {
    String id PK
    String clientOrderId UK
    String accountId
    TradingEnv env
    String instrumentId
    OrderSide side
    OrderType type
    TimeInForce tif
    Decimal qty
    Decimal limitPrice
    Decimal stopPrice
    Boolean protective
    OrderStatus status
    String statusReason
    String origin
    String createdBy
    String mandateId
    String signalId
    String approvedBy
    DateTime approvedAt
    String brokerOrderId
    Decimal filledQty
    Decimal avgFillPrice
    Decimal commission
    Decimal refPrice
    String refSource
    DateTime refAt
    Json riskResult
    Json replacement
    String replacesId
    String traceId
    DateTime sentAt
    DateTime createdAt
    DateTime updatedAt
  }
  OrderEvent {
    String id PK
    String orderId
    OrderStatus status
    String detail
    Json data
    DateTime at
  }
  Execution {
    String id PK
    String accountId
    String orderId
    String brokerExecId
    Decimal qty
    Decimal price
    Decimal commission
    String currency
    Decimal fxToBase
    Decimal realizedAsset
    Decimal realizedFxBase
    DateTime at
  }
  Reconciliation {
    String id PK
    String accountId
    Boolean ok
    Json diffs
    String trigger
    String resolvedBy
    DateTime resolvedAt
    DateTime at
  }
  Halt {
    String id PK
    String scope
    String targetId
    String kind
    String cause
    String reason
    String activatedBy
    DateTime activatedAt
    String releasedBy
    DateTime releasedAt
    Json result
  }
```

## الاستراتيجيات والوكلاء

```mermaid
erDiagram
  Strategy ||--o{ StrategyVersion : "strategy"
  StrategyVersion ||--o{ Mandate : "strategyVersion"
  Agent ||--o{ AgentRun : "agent"
  Strategy {
    String id PK
    String name
    String description
    Boolean educational
    DateTime archivedAt
    String createdBy
    DateTime createdAt
  }
  StrategyVersion {
    String id PK
    String strategyId
    Int version
    Json rules
    String contentHash
    String status
    DateTime testedAt
    DateTime approvedAt
    String approvedBy
    String createdBy
    DateTime createdAt
  }
  Mandate {
    String id PK
    String ownerId
    String ownerName
    String accountId
    String brokerId
    TradingEnv env
    String mic
    String_list instrumentIds
    String strategyVersionId
    String contentHash
    Decimal budget
    Decimal maxOrderValue
    Int maxOrdersPerDay
    String currency
    String_list allowedSides
    String status
    String statusReason
    DateTime approvedAt
    DateTime revokedAt
    String revokedBy
  }
  Signal {
    String id PK
    String mandateId
    String strategyVersionId
    String accountId
    String instrumentId
    String side
    DateTime barAt
    Json reason
    String outcome
    String detail
    String orderId
    DateTime createdAt
    String dedupeKey UK
  }
  AiProvider {
    String id PK
    String kind
    String name
    String baseUrl
    String model
    String secretId
    String instructions
    Int maxInputChars
    Int maxOutputTokens
    Int timeoutMs
    Int maxAttempts
    Decimal dailyBudgetUsd
    Decimal monthlyBudgetUsd
    Decimal inputUsdPerM
    Decimal outputUsdPerM
    Int priority
    String_list allowedData
    Boolean allowFallbackFrom
    Boolean enabled
    DateTime lastTestAt
    String lastTestResult
  }
  AiUsage {
    String id PK
    String providerId
    String agentId
    Int inputTokens
    Int outputTokens
    Decimal costUsd
    Boolean ok
    String error
    DateTime at
  }
  Agent {
    String id PK
    String kind
    String name
    String instructions
    String providerId
    String_list accountIds
    String_list instrumentIds
    String_list tools
    Decimal dailyBudgetUsd
    Int everyMinutes
    String status
    DateTime createdAt
    DateTime lastRunAt
  }
  AgentRun {
    String id PK
    String agentId
    String status
    String method
    Json output
    String error
    DateTime startedAt
    DateTime endedAt
  }
  Backtest {
    String id PK
    String strategyVersionId
    String contentHash
    String instrumentId
    Json params
    Json result
    String status
    String error
    String createdBy
    DateTime createdAt
  }
```

## التشغيل والسجلات

```mermaid
erDiagram
  SimOrder ||--o{ SimFill : "simOrder"
  Notification ||--o{ NotificationDelivery : "notification"
  SimAccount {
    String id PK
    String currency
    Json cash
    Json faults
    DateTime createdAt
  }
  SimOrder {
    String id PK
    String simAccountId
    String clientOrderId
    String instrumentId
    OrderSide side
    OrderType type
    TimeInForce tif
    Decimal qty
    Decimal limitPrice
    Decimal stopPrice
    Decimal filledQty
    String status
    String reason
    DateTime createdAt
  }
  SimFill {
    String id PK
    String simOrderId
    Decimal qty
    Decimal price
    Decimal commission
    DateTime at
  }
  SimPosition {
    String simAccountId
    String instrumentId
    Decimal qty
  }
  Setting {
    String key PK
    Json value
    Int version
    String updatedBy
    DateTime updatedAt
  }
  SettingVersion {
    String id PK
    String key
    Int version
    Json value
    String by
    DateTime at
  }
  FeatureFlag {
    String key PK
    String label
    TradingEnv_list envs
    String_list roles
    String_list userIds
    Boolean enabled
  }
  NotificationChannel {
    String id PK
    String kind
    String name
    Json config
    String secretId
    Int minPriority
    Boolean enabled
    DateTime lastTestAt
    String lastTestResult
  }
  NotificationTemplate {
    String event PK
    String titleAr
    String bodyAr
    String titleEn
    String bodyEn
    Int priority
  }
  Notification {
    String id PK
    String event
    Int priority
    String title
    String body
    String titleEn
    String bodyEn
    String link
    String accountId
    DateTime readAt
    DateTime at
  }
  NotificationDelivery {
    String id PK
    String notificationId
    String channelId
    String status
    Int attempts
    String error
    DateTime updatedAt
  }
  PushSubscription {
    String endpoint PK
    String userId
    Json keys
    DateTime createdAt
  }
  JobDefinition {
    String key PK
    String label
    String labelAr
    Int everySec
    Boolean enabled
    Boolean retrySafe
    DateTime lastRunAt
    DateTime nextRunAt
    String lastStatus
    String lastError
    Int lastMs
  }
  JobRun {
    String id PK
    String key
    String trigger
    String status
    String error
    DateTime startedAt
    DateTime endedAt
    Int ms
  }
  ServiceHeartbeat {
    String service PK
    DateTime at
    DateTime startedAt
    Json info
    DateTime restartRequestedAt
  }
  SystemMetric {
    String id PK
    DateTime at
    Json data
  }
  Backup {
    String id PK
    String file
    BigInt sizeBytes
    String sha256
    String trigger
    DateTime createdAt
    DateTime verifiedAt
    Boolean verifyOk
    DateTime restoreTestedAt
    Json restoreTestResult
    DateTime prunedAt
  }
  Report {
    String id PK
    String title
    String period
    DateTime from
    DateTime to
    Json filters
    Json data
    String createdBy
    DateTime createdAt
  }
  ReportSchedule {
    String id PK
    String name
    String period
    String format
    Json filters
    String_list channelIds
    Boolean enabled
    DateTime nextRunAt
    DateTime lastRunAt
  }
  BrowserPolicy {
    String id PK
    String accountId UK
    String_list allowedDomains
    String_list allowedActions
    Int maxMinutes
    String startUrl
    Json fingerprint
    Boolean submitVerified
    String_list sensitiveSelectors
  }
  BrowserSession {
    String id PK
    String policyId
    String accountId
    String status
    String reason
    String startedBy
    DateTime startedAt
    DateTime expiresAt
    DateTime endedAt
  }
  Onboarding {
    String userId PK
    Int step
    Json data
    DateTime updatedAt
  }
  AuditEvent {
    BigInt seq PK
    DateTime at
    String traceId
    String actor
    String action
    String target
    String accountId
    TradingEnv env
    Json data
    String prevHash
    String hash UK
  }
```
