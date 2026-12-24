interface IApiMessage {
  error?: string;
}

interface ApiResponse<T = any> {
  success?: boolean;
  status?: boolean;
  data?: T;
  error?: string;
  message?: string;
  [key: string]: any;
}

// interface IUser {
//   id: string;
//   email: string;
// }

interface IJsonSettingsValue {
  [key: string]: any;
}

interface ISettings {
  uuid: string;
  name: string;
  value_type: "boolean" | "string" | "json";
  value: boolean | string | IJsonSettingsValue;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface ISettingsResponse extends ApiResponse<ISettings> {}

interface IUserTableDetails {
  profile_picture: string;
  name: string;
  username: string;
  email: string;
  last_online?: string | null;
  premium?: boolean;
  check_mark?: boolean;
}

interface IAuthResponse {
  accessToken: string;
  user: IUser;
}

interface IGifts {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
}

interface IUserWithToken {
  token: string;
  user: IUser;
}

interface IUserstat {
  total_users: number;
  today_new_users: number;
  today_active_users: number;
  logged_in_users: number;
  reported_users: number;
  verified_users: number;
}
interface IVerifiedUserstat {
  total_verified_users: number;
  total_active_subscribers: number;
  greencheck_verified_users: number;
  greencheck_active_subscribers: number;
  premium_verified_users: number;
  premium_active_subscribers: number;
}

interface IReportStats {
  total_reports: number;
  total_user_reports: number;
  total_post_reports: number;
  total_echo_reports: number;
  total_live_stream_reports: number;
  total_marketplace_reports: number;
  total_comment_reports: number;
  total_vflix_reports?: number;
  total_trybe_reports?: number;
  total_atc_reports?: number;
  by_status?: { open: number; in_review: number; resolved: number; dismissed: number; closed_today: number };
}

interface IPostStats {
  total_posts: number;
  total_image_posts: number;
  today_posts: number;
  reported_posts: number;
  total_likes: number;
  ios_posts: number;
  android_posts: number;
}

interface IPostOverview {
  kpis: {
    total: number;
    active: number;
    taken_down: number;
    shadow_limited: number;
    open_reports: number;
    in_review: number;
    today: number;
  };
  by_status: Record<string, number>;
  by_reason: { reason: string; count: number }[];
  trends: { date: string; posts: number; reports: number }[];
  engagement: { likes: number; replies: number; shares: number; views: number };
  media_mix: { image: number; video: number; text: number };
  funnel: { received: number; open: number; in_review: number; resolved: number; dismissed: number };
  top_posts: IPosts[];
  reported_posts: IPosts[];
  recent_actions: IEnforcementAction[];
}

interface IAuthorRisk {
  uuid: string;
  name: string;
  username: string;
  profile_picture: string;
  status: string;
  strike_count: number;
  suspended_until: string | null;
  created_at: string;
}

interface IPostQueueRow extends IPosts {
  author_risk: IAuthorRisk | null;
  report_count: number;
  first_reported: string;
  last_reported: string;
  top_reason: string;
  priority: number;
}

interface IPostQueueResponse extends IPaginatedResponse<IPostQueueRow> {}

interface IEnforcementAction {
  uuid: string;
  action: string;
  service_type?: string;
  target_id: string | null;
  target_user_id: string | null;
  report_id?: string | null;
  admin_id?: string | null;
  reason: string | null;
  result: string;
  created_at: string;
}

interface IEnforcementResponse extends IPaginatedResponse<IEnforcementAction> {}

interface IPostDetailReport {
  uuid: string;
  status: string;
  reason: string;
  note?: string | null;
  reporter: { uuid: string; name: string; username: string } | null;
  created_at: string;
}

interface IPostDetailHistory {
  uuid: string;
  action: string;
  scope: "content" | "author";
  reason: string | null;
  result: string;
  admin_id: string | null;
  created_at: string;
}

interface IPostSnapshot {
  uuid: string;
  caption: string;
  status: string;
  is_duplicate: boolean;
  deleted_at: string | null;
  created_at: string;
  media: IMedia[];
  user: { uuid: string; name: string; username: string; profile_picture: string } | null;
  is_current?: boolean;
}

interface IPostThread {
  root_id: string;
  is_root: boolean;
  part_count: number;
  reply_count: number;
  parts: IPostSnapshot[];
}

interface IPostReply extends IPostSnapshot {
  likes_count: number;
  replies_count: number;
}

interface IPostDetail {
  // NOTE: the Admin API deep-snake-cases response keys, so this is post_details
  // (not postDetails) and nested dates are created_at / updated_at.
  post_details: {
    uuid: string;
    status: string;
    is_duplicate: boolean;
    deleted_at: string | null;
    trybe_id: string | null;
    // Anonymous in the app (a Trybe's Confessions-type tab); staff see the author.
    is_anonymous?: boolean;
    category_id?: number | null;
    post_type: "single" | "thread" | "reply" | "quote";
    is_reply: boolean;
    is_quote: boolean;
    thread: IPostThread;
    parent: IPostSnapshot | null;
    quoted: IPostSnapshot | null;
    metrics: {
      likes: number;
      replies: number;
      shares: number;
      views: number;
      impressions: number;
      unique_views: number;
      clicks: number;
      engagements: number;
      report_count: number;
      open_report_count: number;
      address: string;
      audience: string;
      created_at: string;
      updated_at: string;
    };
    author: IAuthorRisk | null;
    content: { caption: string; media: IMedia[] };
    reports: IPostDetailReport[];
    history: IPostDetailHistory[];
    replies: IPostReply[];
  };
}

interface IAtcStats {
  episodes: {
    total: number;
    active: number;
  };
  applications: {
    overall: {
      total: number;
      pending: number;
      approved: number;
      declined: number;
    };
    period: {
      label: string;
      total: number;
      pending: number;
      approved: number;
      declined: number;
    };
  };
  engagement: {
    total_votes: number;
    total_likes: number;
    total_comments: number;
  };
}

interface ISuggestion {
  uuid: string;
  name: string;
  description: string;
  status: string;
  target_month: string;
  approved_by?: string;
  approved_at?: string;
  // Picked by the monthly cycle rather than staff; another name can replace it.
  auto?: boolean;
  created_at: string;
  updated_at: string;
}

type IATCCycleAction = "created" | "already_set_up" | "window_closed" | "needs_staff" | "busy";

interface IATCCycleEpisode {
  uuid: string;
  name: string;
  status: string;
  start_date: string;
  end_date: string;
}

interface IATCCycle {
  month: { value: string; label: string; start: string; end: string };
  episode: IATCCycleEpisode | null;
  active_episode: IATCCycleEpisode | null;
  suggestions: { total: number; pending: number; approved: number; rejected: number };
  picked: { uuid: string; name: string; auto: boolean; approved_at: string } | null;
  ai_enabled: boolean;
  next_check_at: string;
}

interface IKeyInformation {
  icon: string;
  text: string;
}

interface IRequirement {
  icon: string;
  text: string;
}

interface ITimeline {
  title: string;
  date: string;
}

interface IEpisode {
  uuid: string;
  name: string;
  description: string;
  start_date: string;
  end_date: string;
  status: "active" | "inactive" | "completed";
}

interface IATCChallengeInfo {
  period: string;
  episode: IEpisode;
  key_information: IKeyInformation[];
  requirements: IRequirement[];
  timelines: ITimeline[];
}

interface IATCChallengeInfoResponse {
  status: boolean;
  message: string;
  data: IATCChallengeInfo;
}

interface IATCData {
  approved: boolean;
  current_month: {
    value: string;
    label: string;
  };
  suggestions: ISuggestion[];
}

interface IMarketSquareStats {
  total_products: number;
  today_products: number;
  total_shops: number;
  reported_products: number;
}

interface IEchoStats {
  total_echoes: number;
  new_echoes: number;
  live_echoes: number;
  total_participants: number;
  total_gifts: number;
}

interface ILivestreamCategory {
  id: number;
  name: string;
  icon: string;
  icon_id: string;
  description: string;
  status?: boolean;
  streams_count?: number;
  trybe_type?: { uuid: string; name: string } | null;
  // Order in the app, lowest first; off = not offered when going live.
  position?: number;
  is_active?: boolean;
  created_at: string;
  updated_at: string;
}

interface ITopPerformanceCategory {
  id: number;
  name: string;
  icon: string;
  icon_id: string;
  description: string;
  streams_count: number;
}

interface ILivestreamCategoryResponse {
  categories: ILivestreamCategory[];
}

interface ILivestreamStats {
  total_livestreams: number;
  new_livestreams: number;
  currently_live: number;
  total_gifts?: number;
}

interface IOverviewData {
  total: number;
  icon: string;
  bgcolor: string;
  shape: StaticImageData;
  title: string;
  link?: string;
  activeSubscribers?: number;
}

interface IPaginatedResponse<T> {
  current_page?: string;
  data: T[];
  per_page?: number;
  total?: number;
  last_page?: number;
}

interface IUserPost {
  caption: string;
  likes_count: string;
  comments_count: string;
  shares_count: string;
  views_count: string;
  created_at: string;
}

interface IUserActivityPerson {
  uuid: string;
  name: string | null;
  username: string;
  profile_picture: string | null;
  created_at?: string;
}

interface IUserActivity {
  window_days: number;
  today: string;
  usage: {
    online: boolean;
    last_online: string | null;
    days_active: { d7: number; d30: number; d90: number; total: number };
    first_active_day: string | null;
    last_active_day: string | null;
    platform: string | null;
    app_version: string | null;
    visits_tracked_since: string | null;
    sections: { section: string; days: number }[] | null;
  } | null;
  // Estimated from 5-minute slots with a signed-in request; null until recorded.
  time: {
    tracked_since: string;
    total_minutes: number;
    active_days: number;
    avg_minutes_per_active_day: number;
    today_minutes: number;
    last_seen_at: string | null;
    by_hour: number[];
  } | null;
  series: { day: string; active: boolean | null; minutes: number | null; created: number | null }[];
  content: Record<
    | "posts" | "replies" | "vflix" | "vflix_comments" | "echoes_hosted" | "livestreams_hosted"
    | "meetings_hosted" | "products" | "atc_entries" | "bookmarks",
    number | null
  > | null;
  engagement: Record<
    | "followers" | "following" | "likes_received" | "views_received" | "likes_given" | "messages_sent"
    | "calls" | "votes_cast" | "trybes" | "reports_filed" | "gifts_sent" | "gift_coins_sent"
    | "gifts_received" | "gift_coins_received",
    number | null
  > | null;
  referrals: {
    invited: number;
    referral_count: number;
    welcome_paid: number | null;
    profile_completed: number | null;
    engagement_reached: number | null;
    invited_by: IUserActivityPerson | null;
    recent: IUserActivityPerson[];
  } | null;
  interests: { key: string; label: string }[] | null;
  devices: { platform: string; updated_at: string }[] | null;
}

interface IUserWallet {
  balance: string;
  new_gifts_count: number;
  status: string;
}

interface IGetExchangeRate {
  usd_value: string;
  cowry_value: string;
}

interface IGetCowryTopupMetadata {
  payment_event: string;
  payment_user_id: string;
}

interface IUserSummary {
  uuid: string;
  name: string;
  username: string;
  email: string;
  verified_status: number;
  checkmark_verification_status: boolean;
  premium_verification_status: boolean;
  profile_picture: string;
  online: boolean;
  verification_badge: string;
}

interface IUser {
  user_details: {
    profile: {
      id: string;
      username: string;
      name: string;
      email: string;
      phone: string | null;
      address: {
        city: string;
        country: string;
        address: string;
        timezone: string;
      };
      gender: string;
      date_of_birth: string;
      profession: string;
      bio: string;
      last_online: string | null;
      status:
        | "active"
        | "suspended"
        | "disabled"
        | "reported"
        | "flagged"
        | "banned"
        | "shadow_hidden"
        | "archived";
      verified_status: number;
      profile_picture: string;
      profile_banner: string;
      followers: number;
      following: number;
      posts_count: number;
      is_private: boolean;
      check_mark: boolean;
      premium: boolean;
      online: boolean;
      verification_badge: string;
      account_type: string;
      registration_type: string;
      referral_code?: string;
      referral_count?: number;
      created_at: string;
    };
    shop: {
      logo: string;
      number_of_products: number;
      number_of_orders: number;
    };
    posts: IUserPost[];
    wallet: IUserWallet[];
  };
  actions?: any;
}

interface IUsersResponse extends IPaginatedResponse<IUser> {}

interface IUserLite {
  uuid: string;
  name: string;
  username: string;
  email: string;
  profile_picture: string;
  status: string;
  account_type: string;
  registration_type: string;
  verification_badge: string;
  online: boolean;
  created_at: string;
  report_count?: number;
}

interface IUserOverview {
  kpis: {
    total: number;
    active: number;
    new_7d: number;
    verified: number;
    online: number;
    suspended: number;
    banned: number;
    flagged: number;
    open_reports: number;
  };
  by_status: Record<string, number>;
  by_account_type: Record<string, number>;
  recent_signups: IUserLite[];
  reported_users: IUserLite[];
}

interface IUserDetail {
  user_details: {
    profile: IUser["user_details"]["profile"];
    content_counts: {
      posts: number;
      echoes: number;
      livestreams: number;
      followers: number;
      following: number;
    };
    moderation: {
      status: string;
      strike_count: number;
      suspended_until: string | null;
      moderation_reason: string | null;
      moderated_by: string | null;
      moderated_at: string | null;
      report_count: number;
      open_report_count: number;
    };
    reports: IPostDetailReport[];
    history: {
      uuid: string;
      action: string;
      service_type?: string;
      scope: "account" | "content";
      reason: string | null;
      result: string;
      admin_id: string | null;
      created_at: string;
    }[];
    shop: null | { logo?: string };
    coin_wallet: { balance: number; newGiftsCount?: number; status?: string }[];
    cowry_wallet: { balance: number; newGiftsCount?: number; status?: string; currency?: string }[];
  };
}

interface IUserWallet {
  coins: { account_id: string; status: string; balance: number } | null;
  earnings: { account_id: string; status: string; cowries: number; usd: number } | null;
  totals: {
    coins_bought: number;
    coins_on_gifts: number;
    coins_on_votes: number;
    coins_from_staff: number;
    earned_from_gifts_usd: number;
    rewards_usd: number;
    earnings_from_staff_usd: number;
    paid_out_usd: number;
    in_payout_usd: number;
  };
  // Live games and Fair share; absent from older Admin APIs.
  live_giveaways?: {
    given_away_coins: number;
    won_coins: number;
    won_cowries: number;
    won_cowries_usd: number;
    held_now_coins: number;
    sponsor_paid_coins: number | null;
    sponsor_fee_earned_cowries: number;
    sponsor_fee_earned_usd: number;
    taken_back_coins: number;
    taken_back_cowries: number;
  };
  staff_credits: {
    transaction_id: string;
    created_at: string;
    unit: "coins" | "earnings";
    coins: number | null;
    usd: number;
    description: string;
    staff_note: string | null;
    staff: { id: string; name: string } | null;
  }[];
  cowry_rate_usd: number;
}

interface IWalletCreditRequest {
  unit: "coins" | "earnings";
  amount: number;
  description: string;
  staff_note?: string;
  request_id: string;
}

interface IWalletCreditResult {
  transaction_id: string;
  unit: "coins" | "earnings";
  coins: number | null;
  usd: number | null;
  cowries: number | null;
  description: string;
  already_credited: boolean;
}

interface IVerifiedUsers {
  uuid: string;
  name: string;
  username: string;
  email: string;
  registration_type: string;
  account_type: string;
  phone_number: string | null;
  profile_picture: string;
  cover_photo: string;
  gender: string;
  dob: string;
  country: string;
  city: string;
  profession: string;
  bio: string;
  timezone: string;
  verified_status: number;
  checkmark_verification_status: boolean;
  premium_verification_status: boolean;
  verification_badge: string;
  online: boolean;
  last_online: string | null;
  is_private: boolean;
  has_two_factor_auth: boolean;
  status:
    | "active"
    | "suspended"
    | "disabled"
    | "reported"
    | "flagged"
    | "banned"
    | "shadow_hidden"
    | "archived";
  address: string;
  latitude: string;
  longitude: string;
  referrer: string | null;
  websocket_url: string;
  referral_code: string;
  referral_count: number;
  can_reset_password: boolean;
  has_received_reg_bonus_from_vs: boolean;
  has_rated_ios: boolean;
  has_rated_android: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface IVerifiedUsersResponse extends IPaginatedResponse<IVerifiedUsers> {}

// A staff member's second step at sign-in (Settings → Security).
interface ISignInMethod {
  uuid: string;
  type: "authenticator" | "passkey" | "email";
  name: string;
  email?: string;
  created_at: string;
  last_used_at: string | null;
}

interface ISecurityOverview {
  methods: ISignInMethod[];
  backup_codes_left: number;
}

interface IAdminUsers {
  uuid: string;
  email: string;
  name: string;
  is_active: boolean;
  is_super_admin: boolean;
  must_change_password?: boolean;
  totp_enabled_at?: string | null;
  role: string;
  status:
    | "active"
    | "suspended"
    | "disabled"
    | "reported"
    | "flagged"
    | "banned"
    | "shadow_hidden"
    | "archived";
  created_at: string;
  updated_at: string;
}

interface IRandomUsers {
  uuid: string;
  name: string;
  username: string;
  email: string;
  registration_type: string;
  account_type: string;
  phone_number: string | null;
  profile_picture: string;
  cover_photo: string | null;
  gender: string | null;
  dob: string | null;
  country: string | null;
  city: string | null;
  profession: string | null;
  bio: string | null;
  timezone: string;
  verified_status: 0;
  checkmark_verification_status: boolean;
  premium_verification_status: boolean;
  online: boolean;
  last_online: string | null;
  is_private: boolean;
  has_two_factor_auth: boolean;
  status: string;
  address: string | null;
  latitude: string | null;
  longitude: string | null;
  referrer: string | null;
  websocket_url: string;
  referral_code: string;
  referral_count: number;
  can_reset_password: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface IRandomUsersResponse extends IPaginatedResponse<IRandomUsers> {}

interface IBillingPlan {
  uuid: string;
  code: string;
  name: string;
  description: string;
  benefits: string[];
  requirements: string[];
  type: string;
  price: string;
  currency: string;
  duration_days: number;
  badge_type: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface IBillingOverview {
  revenue: {
    gross: number;
    net: number;
    fees: number;
    this_month_net: number;
    by_category: { category: string; net: number; count: number }[];
    by_currency: { currency: string; net: number; count: number }[];
    trends: { date: string; net: number }[];
  };
  payments: { total: number; success: number; failed: number; pending: number };
  subscriptions: { active: number; total: number; by_status: Record<string, number> };
  gifting: { total_sent: number; total_value: number };
  plans: { total: number; active: number };
}

interface IUserStatusList {
  name: string;
  value: string;
}
interface IPostStatusList {
  name: string;
  value: string;
}

interface IUserStatusListResponse extends IPaginatedResponse<IUserStatusList> {}

interface IMedia {
  thumbnail: string;
  url: string;
  type: "image" | "video" | "audio";
  // Voice notes: url is the preview card older apps show; play audio_url.
  audio_url?: string | null;
  duration?: number | null;
  waveform?: number[] | null;
}

// A voice note's transcript, made the first time anyone asks for it.
interface IVoiceTranscript {
  status: "ready" | "processing" | "no_speech" | "unavailable";
  text: string | null;
  language: string | null;
  retry_after: number | null;
  message: string | null;
}

interface IVflixComment {
  uuid: string;
  // The author's own words; null when the comment is only a photo or a voice note.
  text: string | null;
  voice: { url: string; duration: number | null; waveform: number[] | null } | null;
  image?: { url: string; thumbnail: string | null } | null;
  likes_count: number;
  replies_count: number;
  removed: boolean;
  created_at: string;
  user: { uuid: string; name: string | null; username: string | null; profile_picture: string | null } | null;
}

interface IPosts {
  uuid: string;
  caption: string;
  parent_post_id: string | number;
  root_post_id: string;
  quote_post_id: string | null;
  thread_id: string;
  status:
    | "active"
    | "suspended"
    | "disabled"
    | "reported"
    | "flagged"
    | "banned"
    | "shadow_hidden"
    | "archived";
  views_count: number;
  shares_count: number;
  likes_count: number;
  replies_count: number;
  is_duplicate?: boolean;
  report_count?: number;
  is_reply?: boolean;
  is_quote?: boolean;
  in_thread?: boolean;
  thread_part_count?: number;
  post_type?: "single" | "thread" | "reply" | "quote";
  created_at: string;
  user: {
    uuid: string;
    name: string;
    username: string;
    email: string;
    registration_type: string;
    account_type: string;
    phone_number: string | null;
    profile_picture: string;
    cover_photo: string;
    gender: string;
    dob: string | null;
    country: string;
    city: string;
    profession: string;
    bio: string;
    timezone: string;
    verified_status: number;
    online: boolean;
    last_online: string | null;
    is_private: boolean;
    has_two_factor_auth: boolean;
    status: string;
    address: string | null;
    latitude: string | null;
    longitude: string | null;
    referrer: string | null;
    referral_code: string;
    referral_count: number;
    can_reset_password: boolean;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
  };
  media: IMedia[];
  actions?: any;
}

interface IPostResponse extends IPaginatedResponse<IPosts> {}

interface ILivestreams {
  uuid: string;
  title: string;
  cover: string;
  status: EchoStatus;
  privacy: string;
  orientation: string;
  users: number;
  gifts: number;
  likes: number;
  diamonds: number;
  cowries_earned: number;
  comments_count: number;
  shares_count: number;
  duration: number;
  // duration is seconds too; live_viewers is who is watching now (live only, null = unknown).
  duration_seconds?: number;
  live_viewers?: number | null;
  hls_ready?: boolean;
  trybe?: ILivestreamTrybe | null;
  list_override?: LiveListOverride | null;
  list_override_reason?: string | null;
  end_reason?: string | null;
  unique_viewers?: number;
  peak_viewers?: number;
  created_at: string;
  host: IEchoHostLite | null;
  category: IEchoCategoryLite | null;
  report_count?: number;
  actions?: any;
}

// Staff placement in the live list: pinned to the top, pushed down, or hidden from list and search.
type LiveListOverride = "pin" | "down" | "hide";
type LiveState = "running" | "held" | "paused";

interface ILivePanel {
  state: LiveState;
  watching_now: number | null;
  peak_viewers: number | null;
  held_until: string | null;
  held_seconds_left: number | null;
  paused_at: string | null;
  ends_at: string | null;
  seconds_left: number | null;
  goal: {
    title: string | null;
    target: number;
    progress: number;
    // false: Redis had no count, so this is the last saved figure.
    progress_live: boolean;
    gift: { uuid: string; name: string; icon: string } | null;
  } | null;
  // The comment the host pinned, from Realtime.
  pinned_comment?: {
    comment_id: string | null;
    message: string | null;
    author: Partial<ILivestreamPerson> | null;
  } | null;
  // Redis didn't answer, so whether a comment is pinned is unknown.
  pinned_comment_unknown?: boolean;
}

type ILivePlayer =
  | { kind: "live" | "recording"; url: string }
  | { kind: null; url: null; reason: "no_stream" | "not_started" | "no_recording" };

// What staff can clear on a live.
type LiveClearField = "title" | "goal_title" | "pin";

interface ILivestreamTrybe {
  uuid: string;
  name: string | null;
}

interface ILivestreamPerson {
  uuid: string;
  name: string | null;
  username: string | null;
  profile_picture: string | null;
}

interface ILivestreamCohost {
  user: ILivestreamPerson;
  role: string;
  status: string;
  joined_at: string;
  updated_at: string;
}

interface ILivePersonLookup {
  user: ILivestreamPerson;
  is_host: boolean;
  on_stage: { role: string; status: string } | null;
  removal: { reason: LiveRemovalReason; created_at: string } | null;
  // null: Redis couldn't say.
  watching: boolean | null;
}

// Who did something on a live: staff, a person in the app, or an id neither knows.
type ILiveActor =
  | { kind: "staff"; uuid: string; name: string | null }
  | ({ kind: "user" | "unknown" } & ILivestreamPerson);

type LiveStageKind = "joined" | "left" | "not_joining" | "removed" | "seat_expired" | "reconnecting" | "back";

interface ILiveStageEvent {
  id: string;
  user: ILiveActor | null;
  kind: LiveStageKind;
  by: ILiveActor | null;
  reason: string | null;
  created_at: string;
}

// removed: the host removed them; blocked: the host blocked them; staff: VillageSquare.
type LiveRemovalReason = "removed" | "blocked" | "staff";

interface ILiveRemoval {
  id: string;
  user: ILiveActor | null;
  reason: LiveRemovalReason;
  removed_by: ILiveActor | null;
  created_at: string;
  lifted_at: string | null;
  lifted_by: ILiveActor | null;
}

interface ILiveRemovalsPage extends IPaginatedResponse<ILiveRemoval> {
  // Not lifted yet.
  active: number;
}

interface ILivestreamGiftTotals {
  gifts: number;
  coins: number;
}

interface ILivestreamGiftSummary {
  totals: ILivestreamGiftTotals & {
    senders: number;
    from_viewers: ILivestreamGiftTotals;
    from_host: ILivestreamGiftTotals;
  };
  top_gifters: (ILivestreamGiftTotals & { user: ILivestreamPerson; is_host: boolean })[];
  receivers: (ILivestreamGiftTotals & { user: ILivestreamPerson; is_host: boolean; from_host: ILivestreamGiftTotals })[];
}

// Page 1 carries the summary too; later pages only the gifts.
type ILivestreamGifts = Partial<ILivestreamGiftSummary> & {
  gifts: IPaginatedResponse<{
    id: number;
    sender: ILivestreamPerson;
    receiver: ILivestreamPerson;
    from_host: boolean;
    gift: { uuid: string; name: string | null; icon: string | null; value: number };
    created_at: string;
  }>;
};

interface ILivestreamStatusList {
  name: string;
  value: string;
}

interface ILivestreamOverview {
  kpis: {
    total: number;
    live: number;
    scheduled: number;
    ended: number;
    total_viewers: number;
    total_gifts: number;
    open_reports: number;
    today: number;
    watching_now?: number | null;
  };
  by_status: Record<string, number>;
  by_category: { name: string; count: number }[];
  engagement: { viewers: number; gifts: number; likes: number; comments: number; shares: number; diamonds: number; cowries: number };
  live_now: ILivestreams[];
  top_streams: ILivestreams[];
  reported_streams: ILivestreams[];
}

interface ILivestreamDetail {
  stream_details: {
    uuid: string;
    title: string;
    cover: string;
    status: EchoStatus;
    privacy: string;
    orientation: string;
    hls_ready?: boolean;
    trybe?: ILivestreamTrybe | null;
    category: (IEchoCategoryLite & { is_active?: boolean }) | null;
    list_override?: LiveListOverride | null;
    list_override_reason?: string | null;
    end_reason?: string | null;
    audience?: { unique_viewers: number; peak_viewers: number };
    // Only while the live runs.
    live?: ILivePanel | null;
    settings: {
      comments_enabled: boolean;
      questions_enabled: boolean;
      gifting_enabled: boolean;
      requests_enabled: boolean;
    };
    timing: {
      start_datetime: number;
      end_datetime: number;
      start_date: string;
      start_time: string;
      duration_minutes: number;
      duration_seconds?: number;
      created_at: string;
    };
    metrics: {
      viewers: number;
      live_viewers?: number | null;
      gifts: number;
      likes: number;
      diamonds: number;
      cowries_earned: number;
      comments_count: number;
      shares_count: number;
      avg_watch_time_seconds: number;
      new_followers: number;
      report_count: number;
      open_report_count: number;
    };
    host: IEchoHostLite | null;
    cohosts?: ILivestreamCohost[];
    reports: IPostDetailReport[];
    actions: { can_force_end: boolean; can_change_placement?: boolean };
  };
}

interface ILivestreamSetting {
  name: string;
  value: unknown;
  saved: boolean;
  updated_at: string | null;
  super_admin_only: boolean;
  can_edit: boolean;
}

interface ILivestreamSettings {
  settings: ILivestreamSetting[];
  exempt_users: ILivestreamPerson[];
  fixed_timers: {
    host_hold_seconds: number;
    seat_hold_seconds: number;
    pause_seconds: number;
    joining_seconds: number;
  };
}

interface ILivestreamResponse extends IPaginatedResponse<ILivestreams> {}

interface IEchoHostLite {
  uuid: string;
  name: string;
  username: string;
  profile_picture: string;
}

interface IEchoCategoryLite {
  id: number;
  name: string;
}

type EchoStatus = "live" | "scheduled" | "ended" | "saved";

interface IEchoes {
  uuid: string;
  title: string;
  cover: string;
  status: EchoStatus;
  privacy: string;
  is_recurring: boolean;
  users: number;
  peak_listener_count: number;
  total_listeners_ever: number;
  total_gifts: number;
  total_likes: number;
  total_reactions: number;
  duration: number;
  duration_seconds: number;
  has_replay: boolean;
  start_at: string | null;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
  host: IEchoHostLite | null;
  category: IEchoCategoryLite | null;
  report_count?: number;
  actions?: any;
}

interface IEchosResponse extends IPaginatedResponse<IEchoes> {}

interface IEchoStatusList {
  name: string;
  value: string;
}

interface IEchoCategory {
  id: number;
  name: string;
  icon?: string;
  echoes_count?: number;
  trybe_type?: { uuid: string; name: string } | null;
  created_at?: string;
  updated_at?: string;
}

interface IEchoOverview {
  kpis: {
    total: number;
    live: number;
    scheduled: number;
    ended: number;
    total_listeners: number;
    total_gifts: number;
    open_reports: number;
    today: number;
  };
  by_status: Record<string, number>;
  by_category: { name: string; count: number }[];
  engagement: { listeners: number; gifts: number; reactions: number; likes: number; chat: number };
  live_now: IEchoes[];
  top_echoes: IEchoes[];
  reported_echoes: IEchoes[];
}

interface IEchoParticipant {
  uuid: string;
  name: string;
  username: string;
  profile_picture: string;
  role: string;
  status: string;
}

interface IEchoDetail {
  echo_details: {
    uuid: string;
    title: string;
    description: string | null;
    cover: string;
    status: EchoStatus;
    privacy: string;
    is_recurring: boolean;
    recurrence_pattern: string | null;
    category: IEchoCategoryLite | null;
    settings: {
      chat_enabled: boolean;
      request_to_speak_enabled: boolean;
      questions_enabled: boolean;
      gifting_enabled: boolean;
      recording_enabled: boolean;
    };
    timing: {
      start_at: string | null;
      started_at: string | null;
      ended_at: string | null;
      duration_seconds: number;
      created_at: string;
    };
    metrics: {
      peak_listener_count: number;
      unique_listener_count: number;
      total_listeners_ever: number;
      average_listen_time_seconds: number;
      total_reactions: number;
      total_chat_messages: number;
      total_gifts: number;
      gift_revenue_ngn: number;
      total_likes: number;
      report_count: number;
      open_report_count: number;
    };
    replay: { url: string; duration_seconds: number; views: number; hours_watched: number } | null;
    host: IEchoHostLite | null;
    speakers: IEchoParticipant[];
    listeners: IEchoParticipant[];
    room_bans: {
      user: { uuid: string; name: string; username: string } | null;
      banned_by: { uuid: string; name: string } | null;
      reason: string | null;
      created_at: string;
    }[];
    reports: IPostDetailReport[];
    actions: { can_force_end: boolean };
  };
}

interface IMarketProduct {
  uuid: string;
  name: string;
  price: number;
  description: string;
  created_at: string;
  updated_at: string;
}

type ShopStatus = "active" | "inactive" | "banned";

interface IMarketUserLite {
  uuid: string;
  name: string;
  username: string;
  profile_picture: string;
  created_at?: string;
}

interface IMarketSquareShops {
  uuid: string;
  name: string;
  logo: string | null;
  tagline: string | null;
  website: string | null;
  location: string | null;
  address: string | null;
  status: ShopStatus;
  products_count: number;
  created_at: string;
  updated_at: string;
  user: IMarketUserLite;
}

interface IMarketSquareShopsResponse extends IPaginatedResponse<IMarketSquareShops> {}

interface IProductMedia {
  url: string;
  thumbnail?: string;
  filename?: string;
  type?: "primary" | "gallery";
  media_type?: string;
  transcoded_media_url?: string;
  order?: number;
}

interface IMarketProductLite {
  uuid: string;
  title: string;
  price: number | null;
  currency: { code: string; symbol: string } | null;
  image: string | null;
  featured: boolean;
  in_stock: boolean;
  quantity: number;
  views_count: number;
  reviews_count: number;
  taken_down: boolean;
  created_at: string;
  shop: { uuid: string; name: string; status?: ShopStatus } | null;
  category: { id: number; name: string } | null;
  user: IMarketUserLite | null;
  report_count?: number;
}

interface IMarketProductsResponse extends IPaginatedResponse<IMarketProductLite> {}

interface IMarketReview {
  uuid: string;
  rating: number;
  comment: string | null;
  is_visible: boolean;
  created_at: string;
  user: IMarketUserLite | null;
}

interface IMarketProductDetail extends IMarketProductLite {
  description: string | null;
  address: string | null;
  location: string | null;
  has_discount: boolean;
  discount_percentage: number | null;
  tags: string[];
  attributes: Record<string, any>;
  wishlist_count: number;
  purchase_count: number;
  media: IProductMedia[];
  updated_at: string;
  moderation: { open_reports: number; taken_down: boolean };
  reviews: IMarketReview[];
}

interface IMarketShopDetail {
  uuid: string;
  name: string;
  logo: string | null;
  tagline: string | null;
  website: string | null;
  location: string | null;
  address: string | null;
  status: ShopStatus;
  created_at: string;
  updated_at: string;
  user: IMarketUserLite;
  products_count: number;
  products: IMarketProductLite[];
}

interface IMarketCategory {
  id: number;
  name: string;
  description?: string | null;
  icon: string | null;
  icon_id?: string | null;
  color: string | null;
  products_count: number;
  trybe_type?: { uuid: string; name: string } | null;
  created_at?: string;
}

// A social home tab after the fixed ones. trybe_type null = General (main app).
interface IPostCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  is_anonymous: boolean;
  is_enabled: boolean;
  position: number;
  posts_count: number;
  trybe_type: { uuid: string; name: string } | null;
  created_at: string;
  updated_at: string;
}

interface IMarketOverview {
  kpis: {
    total_products: number;
    total_shops: number;
    today_products: number;
    new_7d_products: number;
    featured: number;
    out_of_stock: number;
    taken_down: number;
    banned_shops: number;
    total_categories: number;
    total_reviews: number;
    open_reports: number;
  };
  by_category: { name: string; count: number }[];
  top_shops: { uuid: string; name: string; products: number }[];
  trends: { date: string; products: number }[];
  recent_products: IMarketProductLite[];
  reported_products: IMarketProductLite[];
}

interface ITickerUser {
  name: string;
  username: string;
  email: string;
  profile_picture: string;
}

interface ITicketstat {
  total: number;
  open: number;
  in_progress: number;
  resolved: number;
  closed: number;
}

interface ITicket {
  title: string;
  description: string;
  status: "open" | "in_progress" | "resolved" | "closed";
  user: ITickerUser;
  actions?: any;
}

interface ITicketResponse extends IPaginatedResponse<ITicket> {}

interface IGifting {
  uuid: string;
  name: string;
  icon: string | "fewfee";
  value: number;
  status: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface IGiftingResponse extends IPaginatedResponse<IGifting> {}

interface IGiftStat {
  uuid: string;
  name: string;
  icon: string;
  value: number | string;
  status: boolean;
  // The live gift panel: order, staff sections, effects; is_new = added in the last 30 days.
  position?: number;
  sections?: GiftSection[];
  blast_key?: string | null;
  sound_key?: string | null;
  is_new?: boolean;
  created_at: string;
  updated_at?: string;
  sent_count: number;
  value_sent: number;
  share: number;
}

type GiftSection = "popular" | "big";

interface IGiftOverview {
  totals: {
    total_gifts: number;
    active_gifts: number;
    disabled_gifts: number;
    total_sent: number;
    total_value_sent: number;
  };
  gifts: IGiftStat[];
  top_gifts: IGiftStat[];
  trend: { date: string; sent: number }[];
}

interface ICoinStat {
  uuid: string;
  name: string | null;
  amount: string;
  price: string;
  in_app_purchase_id: string;
  tag: string | null;
  description: string | null;
  position?: number;
  status: boolean;
  created_at: string;
  updated_at?: string;
  purchases: number;
  revenue: number;
  coins_per_usd: number;
}

interface ICoinOverview {
  totals: {
    total_packages: number;
    active_packages: number;
    disabled_packages: number;
    total_purchases: number;
    total_revenue: number;
    min_price: number;
    max_price: number;
  };
  packages: ICoinStat[];
}

interface ICoins {
  uuid: string;
  name: string;
  amount: string;
  price: string;
  in_app_purchase_id: string;
  tag: string | null;
  description: string | null;
  status: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface ICoinsResponse extends IPaginatedResponse<ICoins> {}

interface IComment {
  text: string;
  user: {
    name: string;
    profile_picture: string;
    created_at: string;
    updated_at: string;
  };
  likes: number;
  created_at: string;
  updated_at: string;
}

interface ISinglePost {
  post_details: {
    metrics: {
      likes: number;
      comments: number;
      shares: number;
      views: number;
      address: string;
      audience: string;
      created_at: string;
      updated_at: string;
    };
    user: {
      name: string;
      profile_picture: string;
      created_at: string;
      updated_at: string;
    };
    content: {
      caption: string;
      media: IMedia[];
    };
    comments: IComment[];
  };
}

interface IReportUser {
  uuid: string;
  name: string;
  username: string;
  email: string;
  registration_type: string;
  account_type: string;
  phone_number: string | null;
  profile_picture: string;
  cover_photo: string;
  gender: string;
  dob: string;
  country: string;
  city: string;
  profession: string;
  bio: string | null;
  timezone: string;
  verified_status: number;
  online: boolean;
  last_online: string | null;
  is_private: boolean;
  has_two_factor_auth: boolean;
  status: string;
  address: string;
  latitude: string;
  longitude: string;
  referrer: string | null;
  referral_code: string;
  referral_count: number;
  can_reset_password: boolean;
  checkmark_verification_status: boolean;
  premium_verification_status: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface IReportActionDetails {
  resolved_at?: string;
  resolved_by?: string;
  resolved_reason?: string;
  resolution_methods?: string[];
  dismissed_at?: string;
  dismissed_by?: string;
  dismissed_reason?: string;
  results?: IReportActionResult[];
}

// What each resolution outcome did: executed, unsupported (doesn't apply to
// this kind of report) or failed.
interface IReportActionResult {
  action: string;
  // unchanged: it was already that way (e.g. removed by an earlier report).
  result: "executed" | "unchanged" | "unsupported" | "failed";
}

interface IReportResolveResult {
  results: IReportActionResult[];
  // This report plus the other open ones on the same item.
  reports_closed?: number;
}

interface IReport {
  id: string;
  reporter_id: string;
  reported_id?: string;
  reason: string;
  report_service_type: string;
  status?: "open" | "in_review" | "resolved" | "dismissed";
  handled_by?: string | null;
  action_details?: IReportActionDetails | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  reporter?: IReportUser;
  reason_ref?: { title: string; description?: string } | null;
  trybe_id?: string | null;
  // Where the report was made from, e.g. a comment in a live.
  context?: IReportContext | null;
  // Reports lists: the report is on a live that is still running (listed first).
  on_live?: boolean;
  live_id?: string | null;
  // Reports lists: seconds since it was made, when the page loaded.
  age_seconds?: number;
}

interface IReportContext {
  livestream_id: string | null;
  comment_id?: string | null;
  comment_text?: string | null;
  // Report detail only: the live it points at.
  livestream?: { uuid: string; title: string | null; status: string } | null;
}

interface IReportPerson {
  uuid: string;
  name: string | null;
  username: string | null;
  profile_picture: string | null;
  status?: string;
}

// What a report is about, by service type.
interface IReportTarget {
  kind: string;
  uuid: string;
  caption?: string | null;
  title?: string | null;
  name?: string | null;
  username?: string | null;
  slug?: string;
  subtitle?: string | null;
  status?: string;
  privacy?: string;
  audience?: string;
  member_count?: number;
  avatar?: string | null;
  profile_picture?: string | null;
  is_anonymous?: boolean;
  is_duplicate?: boolean;
  category?: string | null;
  parent_post_id?: string | null;
  trybe_id?: string | null;
  occupation?: string | null;
  votes_count?: number;
  created_at?: string;
  deleted_at?: string | null;
  author?: IReportPerson | null;
  admins?: IReportPerson[];
  media?: { uuid: string; media_type: string; url: string | null; thumbnail: string | null; has_private_original: boolean }[];
}

interface IReportDetail extends IReport {
  attachments_count: number;
  target: IReportTarget | null;
  trybe: { uuid: string; name: string; slug: string; status: string; avatar: string | null } | null;
  history?: IReportHistoryEntry[];
  related?: { total: number; open: number; items: IRelatedReport[] };
  reporter_record?: { total: number; resolved: number; dismissed: number; open: number } | null;
  owner_record?: {
    user_id: string;
    enforcement_count: number;
    account_reports_count: number;
    recent_enforcement: {
      uuid: string;
      action: string;
      service_type: string | null;
      reason: string | null;
      created_at: string;
      report_id: string | null;
      admin_name: string | null;
    }[];
  } | null;
}

// A staff step on a report (review, release, dismiss, reopen, resolve, or a
// moderation action it ran).
interface IReportHistoryEntry {
  uuid: string;
  action: string;
  reason: string | null;
  result: string;
  metadata: Record<string, any> | null;
  created_at: string;
  admin_id: string | null;
  admin_name: string | null;
}

interface IRelatedReport {
  id: string;
  status: string;
  created_at: string;
  reason: string | null;
  reason_title: string | null;
  reporter_id: string | null;
  reporter_name: string | null;
  reporter_username: string | null;
  reporter_picture: string | null;
}

interface IReportReason {
  uuid: string;
  title: string;
  description: string | null;
  // null: offered on every surface.
  service_type: string | null;
  position: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  reports_count: number;
  open_reports_count: number;
}

interface IVerificationStats {
  pending_requests: number;
  approved_30d: number;
  rejected_30d: number;
  paid_active: number;
  granted_active: number;
  expiring_7d: number;
  badges: { greencheck: number; premium: number };
}

// A verification subscription: paid by the person or granted by staff.
interface IVerifiedAccount {
  uuid: string;
  state: "active" | "ended" | "revoked";
  status: string;
  source: "paid" | "granted";
  badge: "greencheck" | "premium";
  plan: { uuid: string; name: string };
  starts_at: string | null;
  ends_at: string | null;
  is_recurring: boolean;
  renewal_count: number;
  created_at: string;
  note: string | null;
  by_admin: { uuid: string; name: string | null } | null;
  user: {
    uuid: string;
    name: string | null;
    username: string | null;
    profile_picture: string | null;
    verification_badge: string;
    status: string;
  };
}

interface IVerifiedAccountsResponse extends IPaginatedResponse<IVerifiedAccount> {}

interface IGrantVerificationResult {
  badge: string;
  ends_at: string;
  granted: number;
  extended: number;
  unchanged: number;
  skipped: number;
  results: {
    user_id: string;
    name: string | null;
    username: string | null;
    outcome: "granted" | "extended" | "unchanged" | "skipped";
    message?: string;
    ends_at?: string;
  }[];
}

interface IReportResponse extends IPaginatedResponse<IReport> {}

interface IFeedbackStats {
  total_sessions: number;
  total_feedback: number;
  total_feature_requests: number;
  total_untyped: number;
  total_active: number;
  total_completed: number;
  total_abandoned: number;
  total_reviewed: number;
  total_converted: number;
}

interface IFeedbackReview {
  session_id: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
  converted_ticket_id: string | null;
}

interface IFeedbackPerson {
  uuid: string;
  name?: string | null;
  username?: string | null;
  profile_picture?: string | null;
  status?: string;
}

interface IFeedbackSession {
  uuid: string;
  user_id: string;
  type: "feedback" | "feature_request" | null;
  status: "active" | "completed" | "abandoned";
  summary: string | null;
  message_count?: number;
  created_at: string;
  updated_at?: string;
  completed_at?: string | null;
  user?: IFeedbackPerson | null;
  review?: IFeedbackReview | null;
}

interface IFeedbackMessage {
  uuid: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

interface IFeedbackSessionDetail extends IFeedbackSession {
  messages: IFeedbackMessage[];
}

interface IFeedbackResponse extends IPaginatedResponse<IFeedbackSession> {}

interface IPayoutUser {
  uuid: string;
  name: string;
  username: string;
  email: string;
  profile_picture: string;
}

// Payouts held after a refund couldn't be fully taken back.
interface IPayoutHold {
  uuid: string;
  user: {
    uuid: string;
    name: string | null;
    username: string | null;
    email: string | null;
    profile_picture: string | null;
    coin_balance: number;
    cowry_balance: number;
  };
  reason: string;
  provider: string;
  purchase_reference: string;
  shortfall: number;
  created_at: string;
  released_at: string | null;
  released_by: { uuid: string; name: string | null; email: string | null } | null;
}

interface IPayoutHoldsResponse extends IPaginatedResponse<IPayoutHold> {}

interface ICowryBalance {
  cowry_value: {
    balance: string;
  };
  usd_value: {
    balance: string;
  };
  ngn_value: {
    balance: string;
  };
}

interface IFlutterwaveBalance {
  available_balance?: { ngn: string; usd: string };
  ledger_balance?: { ngn: string; usd: string };
}

interface ICowryTransferResult {
  transfer_id: string;
  cowries_each: number;
  credited: string[];
  already_credited: string[];
  skipped: { user_id: string; reason: string }[];
}

interface IRecentTransfer {
  fullname: string;
  username: string;
  email: string;
  amount: string;
  date_transferred: string;
}

interface IRecentTransferResponse extends IPaginatedResponse<IRecentTransfer> {}

interface IQueuedPayout {
  uuid: string;
  amount: number;
  transaction_type: string;
  transaction_category: string;
  transaction_status: string;
  payment_provider: string;
  description: string;
  reference_id: string;
  created_at: string;
  metadata: {
    fee_cowry: number;
    amount_usd: number;
    amount_cowry: number;
    withdrawal_id: string;
    payment_provider: string;
    withdrawal_method: string;
    // Set on automatic payouts waiting for review.
    auto_payout?: { payout_id: string; number: number; cycle_id: string; level: string };
    auto_payout_review?: string;
    withdrawal_init_data: {
      payout_kobo: number;
      naira_amount: string;
      payout_naira: string;
      fixed_fee_naira: string;
      overall_fee_usd: string;
      overall_fee_cowry: string;
      overall_fee_naira: string;
      total_spread_fee_naira: string;
      original_rate_naira_per_usd: string;
      discounted_rate_naira_per_usd: string;
    };
  };
  fees: {
    overall_fee_cowry: string;
    payout_kobo: number;
  };
  user: {
    uuid: string;
    email: string;
    username: string;
    profile_picture: string;
    name: string;
  };
  cowry_balance: number;
  // A frozen account or an unreleased payout hold: the payout can't be sent.
  account_frozen?: boolean;
  payout_hold?: {
    count: number;
    shortfall: number;
    reason: string;
    since: string;
  } | null;
  last_payout: {
    amount: number;
    date: string;
  } | null;
}

interface IPayoutQueueResponse extends IPaginatedResponse<IQueuedPayout> {}

interface IPayoutAttention {
  uuid: string;
  reference_id: string;
  transaction_status: "pending" | "failed" | string;
  amount: number;
  created_at: string;
  payout_naira: number;
  payout_destination: {
    bank_name?: string;
    account_name?: string;
    account_number?: string;
  } | null;
  transfer_id: string | number | null;
  unconfirmed: { at: string; message: string } | null;
  review: { reason: string } | null;
  can_requeue: boolean;
  user: {
    uuid: string;
    name: string;
    username: string;
    email: string;
    profile_picture: string;
  };
}

interface IPayoutAttentionResponse extends IPaginatedResponse<IPayoutAttention> {}

type PayoutVerificationLevel = "none" | "checkmark" | "premium";

interface IPayoutLevel {
  level: PayoutVerificationLevel;
  can_be_paid: boolean;
  cycle_days: number;
  cycle_limit_usd: number | null;
}

interface IPayoutSettings {
  min_followers: number;
  first_cycle_starts_at: string | null;
  min_payout_usd: number;
  fx_spread_percent: number;
  fixed_fee_ngn: number;
  review_first_payout: boolean;
  review_above_usd: number;
  auto_payouts_enabled: boolean;
  updated_at: string;
  updated_by: string | null;
  levels: IPayoutLevel[];
}

interface IPaymentChannel {
  uuid: string;
  key: string;
  label: string;
  provider: string;
  platform: "android" | "ios" | "all";
  enabled: boolean;
  sort_order: number;
  updated_at: string;
}

type IPayoutSettingsUpdate = Partial<
  Omit<IPayoutSettings, "updated_at" | "updated_by">
>;

type PayoutStatus = "pending" | "review" | "processing" | "paid" | "failed" | "cancelled";

interface IPayout {
  uuid: string;
  number: number;
  status: PayoutStatus;
  verification_level: PayoutVerificationLevel;
  amount_usd: number;
  fee_usd: number;
  payout_ngn: number | null;
  method: { bank_name?: string; account_number?: string; account_name?: string } | null;
  review_reason: string | null;
  failure_reason: string | null;
  provider_reference: string;
  provider_transfer_id: string | null;
  ledger_transaction_id: string | null;
  cycle: { uuid: string; number: number; ends_at: string };
  user: { uuid: string; name: string; username: string; email: string; profile_picture: string | null };
  created_at: string;
  sent_at: string | null;
  paid_at: string | null;
  failed_at: string | null;
}

interface IPayoutsResponse extends IPaginatedResponse<IPayout> {}

interface IPayoutCycle {
  uuid: string;
  level: PayoutVerificationLevel;
  number: number;
  starts_at: string;
  ends_at: string;
  status: "scheduled" | "running" | "completed" | "cancelled";
  payouts: number;
  paid: number;
  review: number;
  in_progress: number;
  not_paid: number;
  paid_usd: number;
}

interface ILegacyTransferReport {
  opening_balances_copied: number;
  opening_balances_started_at: string | null;
  missing_count: number;
  missing_cowries: number;
  users: number;
  missing: {
    legacy_transaction_id: string;
    user_id: string;
    username: string | null;
    amount: number;
    transferred_at: string;
    opening_balance_at: string | null;
  }[];
}

interface IPendingVerification {
  uuid: string;
  user_id: string;
  subscription_id: string;
  status: string;
  admin_comments: string;
  current_stage: number;
  reviewed_by: string | null;
  reviewed_at: string | null;
  reviewer?: { uuid: string; name: string | null } | null;
  documents_count?: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  user: {
    uuid: string;
    name: string;
    username: string;
    email: string;
    verified_status: number;
    checkmark_verification_status: boolean;
    premium_verification_status: boolean;
    profile_picture: string;
    online: boolean;
    verification_badge: string;
  };
  subscription: {
    uuid: string;
    user_id: string;
    plan_id: string;
    status: string;
    current_period_start: string;
    current_period_end: string;
    payment_channel: string;
    payment_id: string;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    plan: {
      uuid: string;
      code: string;
      name: string;
      description: string;
      benefits: string[];
      requirements: string[];
      type: string;
      price: string;
      currency: string;
      duration_days: number;
      badge_type: string;
      is_active: boolean;
      created_at: string;
      updated_at: string;
      deleted_at: string | null;
    };
  };
  duration_since_joining: string;
}

interface IPendingVerificationResponse extends IPaginatedResponse<IPendingVerification> {}

interface IVerificationDocument {
  uuid: string;
  user_id: string;
  document_type: string;
  document_url: string;
  rejection_reason: string | null;
  verification_request_id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface IVerificationRequested {
  uuid: string;
  user_id: string;
  subscription_id: string;
  status: string;
  admin_comments: string;
  current_stage: number;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  deleted_at: string | null;
  user: {
    uuid: string;
    name: string;
    username: string;
    email: string;
    verified_status: number;
    checkmark_verification_status: boolean;
    premium_verification_status: boolean;
    profile_picture: string;
    online: boolean;
    verification_badge: string;
  };
  subscription: {
    uuid: string;
    user_id: string;
    plan_id: string;
    status: string;
    current_period_start: string;
    current_period_end: string;
    payment_channel: string;
    payment_id: string;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    plan: {
      uuid: string;
      code: string;
      name: string;
      description: string;
      benefits: string[];
      requirements: string[];
      type: string;
      price: string;
      currency: string;
      duration_days: number;
      badge_type: string;
      is_active: boolean;
      created_at: string;
      updated_at: string;
      deleted_at: string | null;
    };
    payment: {
      uuid: string;
      user_id: string;
      amount: string;
      status: string;
      fee: string;
      net_amount: string;
      currency: string;
      metadata: {
        plan_id: string;
        payment_data: {
          fee: number;
          total: number;
          base_amount: number;
          total_in_kobo: number;
        };
        payment_event: string;
        payment_user_id: string;
        subscription_id: string;
      };
      provider: string;
      provider_reference: string;
      category: string;
      provider_response: {
        id: number;
        log: {
          input: [];
          errors: number;
          mobile: boolean;
          history: [
            {
              time: number;
              type: string;
              message: string;
            },
            {
              time: number;
              type: string;
              message: string;
            },
            {
              time: number;
              type: string;
              message: string;
            },
          ];
          success: boolean;
          attempts: number;
          start_time: number;
          time_spent: number;
        };
        fees: number;
        plan: string | null;
        split: {};
        amount: number;
        domain: string;
        paid_at: string;
        source: string | null;
        status: string;
        channel: string;
        connect: string | null;
        message: string | null;
        currency: string;
        customer: {
          id: number;
          email: string;
          phone: string | null;
          metadata: string | null;
          last_name: string | null;
          first_name: string | null;
          risk_action: string;
          customer_code: string;
          international_format_phone: string | null;
        };
        metadata: {
          plan_id: string;
          payment_data: {
            fee: string;
            total: string;
            base_amount: string;
            total_in_kobo: string;
          };
          payment_event: string;
          payment_user_id: string;
          subscription_id: string;
        };
        order_id: string | null;
        created_at: string;
        reference: string;
        fees_split: string | null;
        ip_address: string;
        subaccount: {};
        plan_object: {};
        authorization: {
          bin: string;
          bank: string;
          brand: string;
          last4: string;
          channel: string;
          exp_year: string;
          reusable: boolean;
          card_type: string;
          exp_month: string;
          signature: string;
          account_name: string | null;
          country_code: string;
          receiver_bank: string | null;
          authorization_code: string;
          receiver_bank_account_number: string | null;
        };
        fees_breakdown: string | null;
        receipt_number: string | null;
        gateway_response: string;
        requested_amount: number;
        transaction_date: string;
        pos_transaction_data: null;
      };
      created_at: string;
      updated_at: string;
      deleted_at: string | null;
    };
  };
  documents: IVerificationDocument[];
  social_metrics: {
    followers_count: number;
    following_count: number;
    date_joined: string;
    duration_since_joining: string;
  };
}

type PushAudience = "all" | "ios" | "android" | "users";
type PushStatus = "scheduled" | "sending" | "sent" | "partial" | "failed" | "cancelled";
// A push to an analytics segment; its target is the segment, not user ids.
type PushSegmentTarget = { segment: string; label: string };

interface IPushNotifications {
  uuid: string;
  title: string;
  body: string;
  category: string;
  target: string[] | PushSegmentTarget;
  status: PushStatus | string;
  audience?: PushAudience | "segment";
  image_url?: string | null;
  // What tapping it opens; keys arrive snake_cased (livestream_id, livestream_room_id).
  data?: Record<string, string> | null;
  scheduled_at?: string | null;
  sent_at?: string | null;
  recipients_count?: number | null;
  success_count?: number | null;
  failure_count?: number | null;
  error?: string | null;
  sent_by?: string | null;
  sent_by_name?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface IPushNotificationResponse extends IPaginatedResponse<IPushNotifications> {}

interface IPushDetail extends IPushNotifications {
  recipients: { uuid: string; name: string; username: string; profile_picture?: string | null }[];
}

interface IPushStats {
  sent: number;
  sent_24h: number;
  sent_7d: number;
  scheduled: number;
  failed_30d: number;
  delivered_30d: number;
  refused_30d: number;
  devices: { ios: number; android: number; total: number };
  broadcasts: { used: number; limit: number; remaining: number; next_slot_at: string | null };
}

interface IPushSendPayload {
  title: string;
  body: string;
  audience: PushAudience;
  user_ids?: string[];
  image_url?: string;
  scheduled_at?: string;
  // Tapping the push opens this running live.
  livestream_id?: string;
}

interface IPushLive {
  uuid: string;
  title: string | null;
  privacy: string;
  hls_ready: boolean;
  in_trybe: boolean;
  // Most watched first; null when the count is unknown.
  watching_now: number | null;
  created_at: string;
  host: ILivestreamPerson | null;
}

interface IVerificationRequestedResponse extends IPaginatedResponse<IVerificationRequested> {}

/* =========================================================================
 * VFlix — short-form vertical video management
 * Contract source: vflix-admin-management-guide.md (§4, §6)
 * Status values are identical to PostStatus, so status chips are shared.
 * ========================================================================= */

type VflixStatus =
  | "active"
  | "disabled"
  | "reported"
  | "flagged"
  | "banned"
  | "shadow_hidden"
  | "archived";

type VflixContentType = "video" | "carousel";

type VflixReportType = "spam" | "nudity" | "parody";

type VflixReportStatus = "open" | "in_review" | "resolved" | "dismissed";

interface IVflixMedia {
  uuid: string;
  media_url: string;
  transcoded_media_url: string | null;
  thumbnail: string;
  media_type: "video" | "image";
  duration: number; // seconds
  is_transcode_complete: boolean;
}

interface IVflixCreator {
  uuid: string;
  name: string;
  username: string;
  profile_picture: string;
}

interface IVflixVideo {
  uuid: string;
  caption: string;
  privacy: string;
  content_type: VflixContentType;
  status: VflixStatus;
  is_featured: boolean;
  is_duplicate: boolean;
  views_count: number;
  likes_count: number;
  comments_count: number;
  shares_count: number;
  gifts_count: number;
  created_at: string;
  deleted_at: string | null;
  moderated_at: string | null;
  media: IVflixMedia[];
  creator: IVflixCreator;
  // present on moderation-queue items only
  report_count?: number;
}

interface IVflixReport {
  id: string;
  reporter_id: string;
  type: VflixReportType;
  reason: string;
  status: VflixReportStatus;
  action_details?: IReportActionDetails | null;
  created_at: string;
}

interface IVflixVideoDetail extends IVflixVideo {
  moderated_by: string | null;
  moderation_reason: string | null;
  address: string | null;
  latitude: string | null;
  longitude: string | null;
  language: string | null;
  culture_tag: string | null;
  series_id: string | null;
  episode_number: number | null;
  audio_id: string | null;
  filter_id: string | null;
  template_id: string | null;
  reports: IVflixReport[];
}

interface IVflixListResponse {
  data: IVflixVideo[];
  total: number;
  current_page: number;
  per_page: number;
  last_page: number;
}

interface IVflixStats {
  total: number;
  by_status: Partial<Record<VflixStatus, number>>;
  featured: number;
  removed: number;
  created_last_7d: number;
}

interface IVflixCreatorSummary {
  total: number;
  by_status: Partial<Record<VflixStatus, number>>;
  total_views: number;
  total_likes: number;
  strikes: number;
}

interface IVflixCreatorView {
  creator: IVflixCreator;
  summary: IVflixCreatorSummary;
  videos: {
    data: IVflixVideo[];
    total: number;
    current_page: number;
    per_page: number;
    last_page: number;
  };
}

interface IVflixUploadPoint {
  label: string;
  count: number;
}

interface IVflixTopCreator {
  creator: IVflixCreator;
  videos: number;
  views: number;
  strikes: number;
}

interface IVflixTopSound {
  id: string;
  name: string;
  tag: string;
  uses: number;
}

interface IVflixCatalogCounts {
  sounds: number;
  filters: number;
  templates: number;
  stickers: number;
  fonts: number;
  colours: number;
  pending_templates: number;
}

// Cross-segment summary for the VFlix landing dashboard (GET /vflix/overview).
interface IVflixOverview {
  kpis: {
    total: number;
    active: number;
    in_moderation: number;
    featured: number;
    removed: number;
    views_30d: number;
  };
  by_status: Partial<Record<VflixStatus, number>>;
  uploads: IVflixUploadPoint[];
  uploads_total: number;
  uploads_delta_pct: number;
  moderation: {
    open: number;
    reported: number;
    flagged: number;
    items: IVflixVideo[];
  };
  transcode: { complete: number; pending: number; failed: number };
  top_creators: IVflixTopCreator[];
  top_videos: IVflixVideo[];
  top_sounds: IVflixTopSound[];
  catalog: IVflixCatalogCounts;
}

// ---- Catalog / Studio assets ----
type VflixAssetKind = "sound" | "filter" | "template" | "sticker" | "font" | "colour";

interface IVflixSound {
  id: string;
  name: string;
  artist: string;
  category: string;
  mood_tags: string[];
  duration: number;
  uses_count: number;
  is_featured: boolean;
  created_at: string;
}

interface IVflixFilter {
  id: string;
  name: string;
  thumbnail: string;
  category: string;
  intensity: number;
  uses_count: number;
  is_active: boolean;
  created_at: string;
}

interface IVflixTemplate {
  id: string;
  name: string;
  cover: string;
  category: string;
  status: "pending" | "approved" | "rejected";
  submitted_by: string;
  uses_count: number;
  created_at: string;
}

interface IVflixSticker {
  id: string;
  name: string;
  image: string;
  pack: string;
  is_active: boolean;
  uses_count: number;
}

interface IVflixFont {
  id: string;
  name: string;
  family: string;
  is_active: boolean;
  uses_count: number;
}

interface IVflixColour {
  id: string;
  name: string;
  hex: string;
  is_active: boolean;
  uses_count: number;
}

interface IVflixCatalogSummary {
  sounds: number;
  filters: number;
  templates: number;
  stickers: number;
  fonts: number;
  colours: number;
  pending_templates: number;
  featured_sounds: number;
  active_filters: number;
}

interface IVflixPaged<T> {
  data: T[];
  total: number;
  current_page: number;
  per_page: number;
  last_page: number;
}

interface IVflixStatusOption {
  name: string;
  value: string;
}

interface IVflixCreatorListItem {
  creator: IVflixCreator;
  videos: number;
  views: number;
  likes: number;
  strikes: number;
  status: "active" | "suspended" | "banned";
  featured_count: number;
  joined: string;
}

interface IVflixReportRow {
  id: string;
  video: { uuid: string; caption: string; thumbnail: string };
  reported_user: IVflixCreator;
  reporter_id: string;
  type: VflixReportType;
  reason: string;
  status: VflixReportStatus;
  action_details?: IReportActionDetails | null;
  created_at: string;
}

// ---- Insights / Ops / Settings ----
interface IVflixNamed {
  name: string;
  value: number;
}

interface IVflixTimePoint {
  label: string;
  views: number;
  uploads: number;
  engagement: number;
}

interface IVflixAnalytics {
  kpis: {
    views: number;
    watch_through: number;
    avg_watch_seconds: number;
    engagement_rate: number;
  };
  trend: IVflixTimePoint[];
  content_mix: { video: number; carousel: number };
  top_videos: IVflixVideo[];
  top_creators: IVflixTopCreator[];
  top_sounds: IVflixTopSound[];
  geography: IVflixNamed[];
  retention: IVflixNamed[];
}

interface IVflixTrendItem {
  rank: number;
  video: IVflixVideo;
  velocity: number;
  boosted: boolean;
  suppressed: boolean;
}

interface IVflixTrending {
  trending: IVflixTrendItem[];
  hot: IVflixTrendItem[];
}

interface IVflixSeries {
  id: string;
  title: string;
  creator: IVflixCreator;
  episodes: number;
  views: number;
  status: "ongoing" | "completed";
  cover: string;
  updated_at: string;
}

interface IVflixPipelineJob {
  id: string;
  video: { uuid: string; caption: string; thumbnail: string };
  status: "queued" | "processing" | "complete" | "failed";
  attempts: number;
  duration_sec: number | null;
  created_at: string;
}

interface IVflixPipeline {
  kpis: { queued: number; processing: number; complete_24h: number; failed_24h: number };
  throughput: IVflixNamed[];
  jobs: IVflixPipelineJob[];
}

interface IVflixEarner {
  creator: IVflixCreator;
  gifts: number;
  coins: number;
}

interface IVflixEarningVideo {
  video: IVflixVideo;
  gifts: number;
  coins: number;
}

interface IVflixMonetization {
  kpis: { total_gifts: number; coin_value: number; paid_out: number; top_earner: string };
  gifts_trend: IVflixNamed[];
  top_earning_videos: IVflixEarningVideo[];
  top_earners: IVflixEarner[];
}

interface IVflixSettings {
  uploads_enabled: boolean;
  comments_default_on: boolean;
  auto_moderation: boolean;
  max_duration_sec: number;
  auto_flag_reports: number;
  weight_engagement: number;
  weight_freshness: number;
  weight_affinity: number;
}

/* =========================================================================
 * Admin coverage: ledger, FAQ, discovery (hashtags, mentions, trending),
 * referrals, notifications sent. Shapes from the Admin API (snake_case).
 * ========================================================================= */

interface IUserBrief {
  uuid: string;
  name?: string | null;
  username?: string | null;
  profile_picture?: string | null;
}

interface ILedgerOwner extends Partial<IUserBrief> {
  system?: boolean;
}

interface ILedgerAccount {
  uuid: string;
  owner_id: string;
  owner_type: "user" | "system";
  account_type: string;
  currency_type: "vs_coin" | "cowry";
  status: "active" | "frozen" | "closed";
  created_at?: string;
  owner?: ILedgerOwner;
  balance?: string;
}

interface ILedgerEntry {
  uuid: string;
  account_id: string;
  entry_type: "debit" | "credit";
  amount: string;
  currency_type: string;
  description: string;
  account?: { account_type: string; owner_type: string; owner?: ILedgerOwner; status: string } | null;
}

interface ILedgerTransaction {
  uuid: string;
  transaction_type: string;
  transaction_category: string | null;
  transaction_status: string | null;
  reference_type: string | null;
  reference_id: string | null;
  description: string;
  reversal_of: string | null;
  payment_provider: string | null;
  metadata?: Record<string, unknown> | null;
  created_at: string;
  entries: ILedgerEntry[];
}

interface ILedgerPage<T> {
  data: T[];
  total: number;
  page: number;
  per_page: number;
  last_page: number;
}

interface ILedgerOverview {
  accounts: { total: number; users: number; frozen: number; closed: number };
  system_accounts: { uuid: string; account_type: string; currency_type: string; status: string; balance: string }[];
  last_24h: { transactions: number; failed: number };
  last_7d: { category: string; currency_type: string; count: number; volume: string }[];
  last_30d: { reversals: number; failed: number };
}

interface ILedgerAccountDetail {
  account: ILedgerAccount;
  // Stored (what the apps use); ledger_balance re-adds the entries.
  balance: string;
  ledger_balance?: string;
  owner?: ILedgerOwner;
  entries?: number;
  last_entry_at?: string | null;
}

// An account whose stored balance disagreed with its entries (nightly check).
interface ILedgerBalanceMismatch {
  uuid: string;
  account_id: string;
  ledger_balance: string;
  stored_balance: string;
  froze_account: boolean;
  found_at: string;
  resolved_at: string | null;
  resolution: string | null;
  resolved_by_name: string | null;
  owner_id: string;
  owner_type: string;
  account_type: string;
  currency_type: string;
  account_status: string;
  owner_name: string | null;
  owner_username: string | null;
}

interface ILedgerRebuildResult {
  account_id: string;
  previous_balance: string;
  balance: string;
  mismatches_closed: number;
  unfrozen: boolean;
}

interface ILedgerReconciliation {
  total_transactions: number;
  balanced_transactions: number;
  discrepancies: { transaction_id: string; debit_sum: string; credit_sum: string; difference: string }[];
}

interface IFaqItem {
  id: number;
  category_id: number;
  question: string;
  answer: string;
  created_at: string;
  updated_at: string;
}

interface IFaqCategory {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
  faqs: IFaqItem[];
}

interface IFaqList {
  total_questions: number;
  categories: IFaqCategory[];
}

interface IHashtag {
  uuid: string;
  display_form: string;
  canonical_form: string;
  usage_count: number;
  last_used_at: string | null;
  created_at: string;
  deleted_at: string | null;
  off_trending?: boolean;
}

interface IHashtagStats {
  total: number;
  hidden: number;
  new_7d: number;
  used_24h: number;
  top_this_week: { uuid: string; display_form: string; usage_count: number; last_used_at: string }[];
}

interface IDiscoveryPost {
  uuid: string;
  caption: string | null;
  status: string;
  is_anonymous: boolean;
  likes?: number;
  replies?: number;
  shares?: number;
  views?: number;
  created_at: string;
  deleted_at?: string | null;
  author?: IUserBrief | null;
}

interface IHashtagDetail extends IHashtag {
  daily_uses: { day: string; uses: number }[];
  recent_posts: IDiscoveryPost[];
}

interface IMention {
  uuid: string;
  created_at: string;
  post_id: string;
  caption: string | null;
  post_status: string;
  is_comment: boolean;
  is_anonymous: boolean;
  mentioned_user: IUserBrief;
  author: IUserBrief | null;
}

interface IMentionStats {
  last_24h: number;
  last_7d: number;
  most_mentioned: { count: number; user: IUserBrief }[];
  top_mentioners: { count: number; people: number; user: IUserBrief }[];
}

interface ITrendingHidden {
  kind: "topic" | "post";
  item_key: string;
  label: string | null;
  reason: string | null;
  hidden_by: string | null;
  hidden_by_name: string | null;
  created_at: string;
  post?: { uuid: string; caption: string | null; author: IUserBrief | null; is_anonymous: boolean } | null;
}

interface ITrendingView {
  window: "1h" | "24h" | "7d";
  source: "live" | "snapshot";
  as_of: string | null;
  hiding_available: boolean;
  topics: { key: string; topic: string; type: string; trend_score: number; mention_count: number; hidden: boolean }[];
  posts: { post_id: string; trend_score: number; hidden: boolean; post: IDiscoveryPost; author: IUserBrief | null }[];
  hidden: ITrendingHidden[];
}

interface IReferral {
  uuid: string;
  referrer: IUserBrief;
  referred_user: IUserBrief;
  welcome_bonus_rewarded: boolean;
  welcome_bonus_rewarded_at: string | null;
  profile_completion_rewarded: boolean;
  profile_completion_rewarded_at: string | null;
  engagement_milestone_rewarded: boolean;
  engagement_milestone_rewarded_at: string | null;
  login_days: number;
  engagement_expired: boolean;
  created_at: string;
}

interface IReferralStats {
  total: number;
  last_7d: number;
  last_30d: number;
  profile_completed: number;
  engaged: number;
  expired: number;
  cowries_paid: { category: string; count: number; amount: string }[];
  rewards: { welcome: number; profile_completion: number; engagement_milestone: number; engagement_login_days: number; engagement_window_days: number };
  top_referrers: { referrals: number; rewarded: number; last_24h: number; last_at: string; user: IUserBrief }[];
}

interface ISentNotification {
  uuid: string;
  type: string;
  message: string | null;
  data: Record<string, any> | null;
  service_type: string | null;
  service_id: string | null;
  is_read: boolean;
  trybe_id: string | null;
  initiator_anonymous: boolean;
  initiator: IUserBrief | null;
  created_at: string;
}

interface ISentNotificationsPage extends IPaginatedResponse<ISentNotification> {
  user: IUserBrief;
  summary: { total: number; unread: number; last_at: string | null; by_type_30d: { type: string; count: number }[] };
}
