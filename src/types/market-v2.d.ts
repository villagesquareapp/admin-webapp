// Marketsquare v2 staff tools and the Purse, as the Admin API sends them.

type MarketListingDecision = "approve" | "reject" | "remove" | "restore";

interface IMarketPerson {
  uuid: string;
  name: string | null;
  username: string | null;
  profile_picture: string | null;
}

interface IMarketStaff {
  uuid: string;
  name: string | null;
}

interface IMarketListingBrief {
  id: string;
  title: string | null;
  status?: string | null;
  price?: number | null;
  currency?: string | null;
  currency_symbol?: string | null;
  photo?: string | null;
}

interface IMarketPage<T> {
  data: T[];
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
}

interface IMarketListingRow {
  id: string;
  title: string;
  status: string;
  status_reason: string | null;
  price: number | null;
  currency: string | null;
  currency_symbol: string | null;
  condition: string | null;
  sale_format: string;
  photo: string | null;
  photos_count: number;
  category_name: string | null;
  created_at: string;
  waiting_since: string;
  overdue: boolean;
  removed_at: string | null;
  removed_reason: string | null;
  seller: IMarketPerson | null;
  store: { id: string; name: string } | null;
}

interface IMarketListingQueue extends IMarketPage<IMarketListingRow> {
  queue: string;
  counts: { in_review: number; price_check: number };
}

interface IMarketStrikeSide {
  role: "seller" | "bidder";
  count: number;
  of: number;
  paused_until: string | null;
  next_clears_at: string | null;
}

interface IMarketListingDetail {
  id: string;
  title: string;
  description: string;
  status: string;
  status_reason: string | null;
  status_changed_at: string | null;
  price: number | null;
  currency: string | null;
  currency_symbol: string | null;
  condition: string | null;
  is_negotiable: boolean;
  sale_format: string;
  quantity: number | null;
  in_stock: boolean;
  place: string | null;
  views_count: number;
  published_at: string | null;
  expires_at: string | null;
  sold_at: string | null;
  created_at: string;
  updated_at: string;
  deleted: boolean;
  photos: { url: string | null; thumbnail: string | null; media_type: string }[];
  specs: { name: string; value: string }[];
  category: { id: number; name: string } | null;
  store: { id: string; name: string; status: string; is_main: boolean } | null;
  seller: IMarketPerson & { strikes: IMarketStrikeSide[] };
  history: {
    id: string;
    from_status: string | null;
    to_status: string;
    reason: string | null;
    at: string;
    actor_role: string;
    actor: ({ kind: "staff" | "user" | "unknown" } & Partial<IMarketPerson>) | null;
  }[];
  removal: {
    reason_sent: string | null;
    at: string | null;
    strike: { id: string; clears_at: string | null } | null;
    appeal_until: string | null;
  } | null;
  appeal: {
    id: string;
    status: string;
    reason: string;
    text: string | null;
    reply_by: string | null;
    decided_at: string | null;
    decision_note: string | null;
    created_at: string;
  } | null;
  can: Record<MarketListingDecision, boolean>;
}

interface IMarketStrike {
  id: string;
  role: string;
  reason: string;
  subject: { type: string; id: string } | null;
  at: string | null;
  clears_at: string | null;
  cleared_at: string | null;
}

interface IMarketAppeal {
  id: string;
  user: IMarketPerson | null;
  subject_type: "listing" | "strike";
  subject_id: string;
  listing:
    | (IMarketListingBrief & { removed_reason: string | null; removed_at: string | null; removed_by: IMarketStaff | null })
    | null;
  strike: IMarketStrike | null;
  reason: string;
  text: string;
  attachments: { url: string; thumbnail: string | null; type: string | null }[];
  status: "open" | "upheld" | "overturned";
  reply_by: string | null;
  overdue: boolean;
  decided_by: IMarketStaff | null;
  decided_at: string | null;
  decision_note: string | null;
  created_at: string;
}

interface IMarketAppealsPage extends IMarketPage<IMarketAppeal> {
  status: string;
  counts: { open: number; overdue: number };
}

interface IMarketStrikeRow {
  user: IMarketPerson | null;
  role: "seller" | "bidder";
  count: number;
  of: number;
  ever: number;
  latest_at: string | null;
  paused_until: string | null;
  next_clears_at: string | null;
  all_clear_at: string | null;
}

interface IMarketStrikesPage extends IMarketPage<IMarketStrikeRow> {
  state: string;
  rules: { pause_after: number; pause_days: number; clear_after_days: number };
}

interface IMarketUserStrikes {
  user: IMarketPerson | null;
  strikes: (IMarketStrike & { listing: IMarketListingBrief | null; counting: boolean; appeal_status: string | null })[];
}

interface IMarketReviewReport {
  id: string;
  reason: string;
  status: "open" | "kept" | "removed";
  reporter: IMarketPerson | null;
  created_at: string;
  reply_by: string | null;
  overdue: boolean;
  resolved_at: string | null;
  resolved_by: IMarketStaff | null;
  reports_count: number;
  review: {
    id: string;
    rating: number;
    comment: string;
    reply: string | null;
    visible: boolean;
    deleted: boolean;
    reviewer_role: string;
    confirmed: boolean;
    reviewer: IMarketPerson | null;
    about: IMarketPerson | null;
    listing: IMarketListingBrief | null;
    created_at: string;
  };
}

interface IMarketReviewReportsPage extends IMarketPage<IMarketReviewReport> {
  status: string;
  counts: { open: number };
}

interface IMarketSettingsGroup {
  key: string;
  values: Record<string, unknown>;
  defaults: Record<string, unknown>;
  saved: boolean;
  updated_at: string | null;
  updated_by: IMarketStaff | null;
  super_admin_only: boolean;
  can_edit: boolean;
}

interface IMarketSettings {
  production: boolean;
  groups: IMarketSettingsGroup[];
}

interface IMarketFlashDeal {
  id: string;
  window_key: string;
  state: "scheduled" | "live" | "ended" | "cancelled";
  starts_at: string;
  ends_at: string;
  price: number;
  regular_price: number;
  units: number;
  claimed: number;
  completed: number;
  waiting: number;
  cancelled_at: string | null;
  created_at: string;
  listing: IMarketListingBrief;
  seller: IMarketPerson | null;
  can_cancel: boolean;
  claims?: {
    id: string;
    buyer: IMarketPerson | null;
    deal_id: string | null;
    status: string;
    held_until: string | null;
    created_at: string;
    ended_at: string | null;
  }[];
}

interface IMarketFlashDealsPage extends IMarketPage<IMarketFlashDeal> {
  state: string;
  counts: { live: number; scheduled: number };
  windows: { key: string; starts_at: string; ends_at: string; deals: number }[];
}

interface IMarketPromotion {
  id: string;
  state: "running" | "ended" | "stopped";
  placement: string;
  days: number;
  coins: number;
  starts_at: string;
  ends_at: string;
  stopped_by: string | null;
  stop_reason: string | null;
  created_at: string;
  listing: IMarketListingBrief;
  seller: IMarketPerson | null;
  results: {
    impressions: number;
    views: number;
    reach: number;
    chats?: number;
    views_per_day?: number;
    usual_views_per_day?: number;
    times_usual?: number | null;
    daily?: { day: string; impressions: number; promoted_views: number; views: number }[];
  };
}

interface IMarketPromotionsPage extends IMarketPage<IMarketPromotion> {
  state: string;
  counts: { running: number; coins_running: number };
}

interface IMarketAuction {
  id: string;
  status: string;
  outcome: string | null;
  window_key: string | null;
  starts_at: string;
  ends_at: string;
  start_price: number;
  reserve_price: number | null;
  buy_now_price: number | null;
  current_bid: number | null;
  bids_count: number;
  bidders_count: number;
  leader: IMarketPerson | null;
  winner: IMarketPerson | null;
  winning_bid: number | null;
  deal_id: string | null;
  pay_due_at: string | null;
  paid_at: string | null;
  offer: { to: IMarketPerson | null; price: number | null; due_at: string | null; kind: string | null } | null;
  viewing: { place: string; at: string | null } | null;
  cancelled_by: string | null;
  cancel_reason: string | null;
  paused_at: string | null;
  ended_at: string | null;
  created_at: string;
  listing: IMarketListingBrief;
  seller: IMarketPerson | null;
  can: { pause: boolean; resume: boolean; cancel: boolean };
}

interface IMarketAuctionsPage extends IMarketPage<IMarketAuction> {
  state: string;
  ending_soon_minutes: number;
  counts: { live: number; paused: number; scheduled: number; ending_soon: number };
}

interface IMarketAuctionDetail extends IMarketAuction {
  watchers: number;
  viewers: number;
  bids: {
    id: string;
    bidder: IMarketPerson | null;
    amount: number;
    max_amount: number | null;
    is_auto: boolean;
    status: string;
    created_at: string;
    withdrawn_at: string | null;
    can_cancel: boolean;
  }[];
  deposits: { id: string; bidder: IMarketPerson | null; amount: number; status: string; created_at: string; ended_at: string | null }[];
  questions: {
    id: string;
    asker: IMarketPerson | null;
    question: string;
    answer: string | null;
    answered_at: string | null;
    hidden: boolean;
    created_at: string;
  }[];
}

// ---- the Purse ----

interface IPurseSummary {
  purses: { active: number; paused: number; setting_up: number };
  work: { verifications: number; disputes: number; holds_checking: number; open_checks: number };
  money: { withdrawals_open: number; withdrawals_failed: number; sending_back: number; on_hold: number };
}

interface IPurseRow {
  user: IMarketPerson | null;
  status: string;
  level: number;
  legal_name: string | null;
  id_type: string | null;
  id_last4: string | null;
  balances: { available: number; held: number };
  open_checks: number;
  opened_at: string | null;
  paused_at: string | null;
  paused_reason: string | null;
  withdraw_paused_until: string | null;
  pin_locked_until: string | null;
  created_at: string;
  updated_at: string;
}

interface IPurseCheck {
  id: string;
  kind: "pause" | "info_request" | "payment";
  hold_id: string | null;
  topup_id?: string | null;
  status: "open" | "closed";
  reason: string | null;
  due_at: string | null;
  answer: { source?: string; text?: string } | null;
  answered_at: string | null;
  opened_by: IMarketStaff | null;
  closed_by: IMarketStaff | null;
  closed_at: string | null;
  created_at: string;
  user?: IMarketPerson | null;
}

interface IPurseChecksPage extends IMarketPage<IPurseCheck> {
  state: string;
}

interface IPurseVerification {
  id: string;
  user?: IMarketPerson | null;
  purse?: { status: string | null; level: number | null; legal_name: string | null };
  level: number;
  kind: string;
  status: string;
  provider: string;
  provider_ref?: string | null;
  failure: string | null;
  details: Record<string, unknown>;
  files_count: number;
  decided_by: IMarketStaff | null;
  decided_at: string | null;
  created_at: string;
}

interface IPurseVerificationsPage extends IMarketPage<IPurseVerification> {
  status: string;
  counts: { manual: number; pending: number };
  failures: string[];
}

interface IPurseHold {
  id: string;
  kind: "payment" | "deposit";
  deal_id: string | null;
  auction_id: string | null;
  listing?: IMarketListingBrief | null;
  role?: "buyer" | "seller";
  buyer: IMarketPerson | null;
  seller: IMarketPerson | null;
  amount: number;
  buyer_fee: number;
  seller_fee: number;
  status: string;
  checking: boolean;
  check?: { reason: string | null; due_at: string | null; opened_at: string | null; opened_by: IMarketStaff | null } | null;
  auto_release_at: string | null;
  final_at: string | null;
  released_at: string | null;
  released_how: string | null;
  ended_at: string | null;
  created_at: string;
  can?: { check: boolean; clear: boolean };
}

interface IPurseHoldsPage extends IMarketPage<IPurseHold> {
  state: string;
  counts: { held: number; disputed: number; checking: number; amount: number };
}

interface IPurseDetail {
  user: IMarketPerson | null;
  status: string;
  level: number;
  legal_name: string | null;
  id_type: string | null;
  id_last4: string | null;
  dob: string | null;
  selfie_passed_at: string | null;
  terms_accepted_at: string | null;
  pin_set: boolean;
  pin_tries: number;
  pin_locked_until: string | null;
  withdraw_paused_until: string | null;
  account: { bank: string | null; number: string; name: string | null } | null;
  paused: { at: string | null; reason: string | null; by: IMarketStaff | null } | null;
  opened_at: string | null;
  created_at: string;
  updated_at: string;
  balances: { available: number; held: number };
  verifications: IPurseVerification[];
  topups: IPurseTopup[];
  bank_accounts: {
    id: string;
    bank_name: string;
    account_number: string;
    account_name: string;
    usable_at: string | null;
    removed_at: string | null;
    created_at: string;
  }[];
  withdrawals: {
    id: string;
    method: string;
    amount: number;
    fee: number;
    status: string;
    provider_ref: string | null;
    failure: string | null;
    bank: string | null;
    sent_at: string | null;
    created_at: string;
  }[];
  holds: IPurseHold[];
  checks: IPurseCheck[];
  disputes: {
    id: string;
    hold_id: string;
    role: "buyer" | "seller";
    other: IMarketPerson | null;
    reason: string;
    reason_label: string;
    status: string;
    outcome: string | null;
    created_at: string;
    updated_at: string;
  }[];
}

interface IPurseDispute {
  id: string;
  hold_id: string;
  deal_id: string | null;
  stage: string;
  status: string;
  reason: string;
  reason_label: string;
  buyer: IMarketPerson | null;
  seller: IMarketPerson | null;
  listing: IMarketListingBrief | null;
  amount: number | null;
  buyer_fee: number | null;
  seller_fee: number | null;
  hold_status: string | null;
  buyer_has_item: boolean;
  due_at: string | null;
  overdue: boolean;
  deadlines: {
    reply_due_at: string | null;
    decide_due_at: string | null;
    return_due_at: string | null;
    second_look_until: string | null;
  };
  second_look_asked_at: string | null;
  outcome: string | null;
  decision_reason: string | null;
  decided_by: IMarketStaff | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
  files_count: { buyer: number; seller: number; return_proof: number };
  buyer_text?: string;
  seller_reply?: string | null;
  deal?: { id: string; status: string | null; price: number | null; handed_over_at: string | null } | null;
  can?: { decide: boolean; refund: boolean; seller: boolean };
  blocked_reason?: string | null;
}

interface IPurseDisputesPage extends IMarketPage<IPurseDispute> {
  state: string;
  counts: { open: number; seller_replied: number; return_check: number; second_look: number };
}

interface IPurseWithdrawal {
  id: string;
  user: IMarketPerson | null;
  method: string;
  topup_id: string | null;
  amount: number;
  fee: number;
  status: string;
  provider_ref: string | null;
  failure: string | null;
  bank: { name: string; account_number: string; account_name: string } | null;
  sent_at: string | null;
  created_at: string;
}

interface IPurseWithdrawalsPage extends IMarketPage<IPurseWithdrawal> {
  counts: { pending: number; sending: number; failed_30d: number };
}

interface IPurseTopup {
  id: string;
  user?: IMarketPerson | null;
  legal_name?: string | null;
  method: string;
  amount: number;
  status: string;
  provider_ref: string | null;
  payer_name: string | null;
  name_matches: boolean | null;
  card_last4: string | null;
  card_returned: number;
  withdrawable_at: string | null;
  completed_at: string | null;
  created_at: string;
}

interface IPurseTopupsPage extends IMarketPage<IPurseTopup> {
  status: string;
  counts: { sending_back: number; amount: number };
}

interface IMarketRuleItem {
  id: string;
  slug: string;
  kind: "prohibited" | "restricted";
  title: string;
  description: string;
  examples: string[];
  keywords: string[];
  condition: string | null;
  law: string | null;
  review: boolean;
  position: number;
  active: boolean;
  created_at: string | null;
  updated_at: string | null;
  updated_by: { uuid: string; name: string | null } | null;
}

interface IMarketRuleItems {
  prohibited: IMarketRuleItem[];
  restricted: IMarketRuleItem[];
}

interface IMarketRulesPageBrief {
  key: string;
  title: string;
  version: number;
  active: boolean;
  updated_at: string | null;
  updated_by: { uuid: string; name: string | null } | null;
}

interface IMarketRulesPage extends IMarketRulesPageBrief {
  body: string;
  preview: string;
  unknown_numbers: string[];
  versions: {
    version: number;
    title: string;
    created_at: string | null;
    created_by: { uuid: string; name: string | null } | null;
  }[];
}

interface IMarketRulesPageVersion {
  version: number;
  title: string;
  body: string;
  created_at: string | null;
}
