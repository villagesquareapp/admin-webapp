// Live games, Fair share and sponsors (livestream v2), as the Admin API sends them.

type LivePlayKind = "game" | "fair_share";
type LivePlayState = "running" | "picking" | "settled" | "ended_early" | "live_ended";

interface ILivePlayStaff {
  uuid: string;
  name: string | null;
}

interface ILivePlayPrize {
  kind: "gift" | "coins" | "none";
  gift: { uuid: string; name: string; icon: string | null; value: number } | null;
  quantity_each: number | null;
  coins_each: number | null;
  each_coins: number;
}

interface ILivePlayPayer {
  kind: "host" | "sponsor";
  user: ILivestreamPerson | null;
}

interface ILivePlayMoney {
  hold_id: string | null;
  hold_status: "held" | "settled" | "returned" | null;
  held: number;
  given: number;
  sponsor_fee: number;
  returned: number;
}

interface ILivePlayRowBase extends ILivePlayMoney {
  id: string;
  status: string;
  state: LivePlayState;
  end_reason: string | null;
  prize: ILivePlayPrize;
  payer: ILivePlayPayer | null;
  winners: number;
  unpaid: number;
  preview: string | null;
  created_at: string;
  ended_at: string | null;
}

interface ILivePlayGameRow extends ILivePlayRowBase {
  kind: "game";
  type: string;
  rounds: number;
  rounds_played: number;
  places_per_round: number | null;
}

interface ILivePlayShareRow extends ILivePlayRowBase {
  kind: "fair_share";
  mode: string;
  places: number;
  answered: number;
  right: number;
}

interface ILivePlayForLive {
  livestream: { uuid: string; title: string | null; status: string };
  totals: { held: number; given: number; sponsor_fee: number; returned: number };
  games: ILivePlayGameRow[];
  share_outs: ILivePlayShareRow[];
}

interface ILivePlayOption {
  id: string;
  text: string;
}

interface ILivePlayReceipt {
  kind: LivePlayKind;
  id: string;
  livestream: { uuid: string; title: string | null; status: string | null };
  host: ILivestreamPerson | null;
  status: string;
  state: LivePlayState;
  end_reason: string | null;
  prize: ILivePlayPrize;
  payer: ILivePlayPayer | null;
  sponsor: {
    user: ILivestreamPerson | null;
    offer: { id: string; up_to: number; used_coins: number; status: string } | null;
    ask: { id: string; room_coins: number; host_cut: number; status: string } | null;
  } | null;
  money: ILivePlayMoney & {
    sponsor_fee_held: number;
    sponsor_fee_percent: number;
    outcome: string | null;
    settled_at: string | null;
    returned_by: ILivePlayStaff | null;
    return_reason: string | null;
  };
  winners: number;
  paid: number;
  unpaid: number;
  cancelled: number;
  reversed: number;
  created_at: string;
  ended_at: string | null;
  // Games
  type?: string;
  phase?: string;
  places?: number | null;
  rounds?: number;
  rounds_played?: number;
  questions?: {
    id: string;
    position: number;
    kind: string;
    text: string | null;
    line: string | null;
    options: ILivePlayOption[];
    right_option_id: string | null;
    seconds: number;
    pays: boolean;
    status: string;
    opens_at: string | null;
    ends_at: string | null;
    answered: number;
    right: number;
    counts: Record<string, number> | null;
    written_by: "host" | "pack" | null;
  }[];
  host_content?: {
    item: { name: string | null; price: number | null; from: string | null; photo_url: string | null } | null;
    matter: string | null;
    sides: { name: string | null; user: ILivestreamPerson | null }[];
    tale_title: string | null;
    pack_id: string | null;
  };
  // Games: what staff hid (the photo, one round's text, or all text when round_id is null).
  staff_hidden?: ILivePlayHidden[];
  // Fair share
  mode?: string;
  question?: {
    id: string | null;
    text: string;
    options: ILivePlayOption[];
    seconds: number;
    right_option_id: string | null;
    opens_at: string | null;
    ends_at: string | null;
    written_by: "host" | "pack";
  } | null;
  answered?: number;
  right?: number;
  counts?: Record<string, number> | null;
  picked_by?: ILivestreamPerson | null;
  again_of?: string | null;
  decided_at?: string | null;
}

interface ILivePlayAnswer {
  question_id: string;
  round: number | null;
  user: ILivestreamPerson;
  option_id: string;
  option_text: string | null;
  is_right: boolean | null;
  answered_ms: number | null;
  answered_at: string | null;
  award: { id: string; status: string; cancel_reason: string | null; rank: number | null } | null;
}

interface ILivePlayReversal {
  currency: "vs_coin" | "cowry";
  wanted: number;
  taken: number;
  reason: string;
  by: ILivePlayStaff | null;
  created_at: string;
}

interface ILivePlayAward {
  id: string;
  kind: LivePlayKind;
  source_id: string;
  livestream_id: string;
  question_id: string | null;
  round: number | null;
  winner: ILivestreamPerson;
  payer: ILivestreamPerson;
  how: string;
  rank: number | null;
  prize_kind: "gift" | "coins";
  gift: { uuid: string; name: string; icon: string | null } | null;
  quantity: number | null;
  coins: number;
  cowries: number;
  answered_ms: number | null;
  status: "decided" | "paid" | "cancelled";
  cancel_reason: string | null;
  created_at: string;
  paid_at: string | null;
  reversed_at: string | null;
  reversal: ILivePlayReversal | null;
  can_reverse: boolean;
  livestream?: { uuid: string; title: string | null };
}

interface ILivePlayPayoutsPage extends IPaginatedResponse<ILivePlayAward> {
  user: ILivestreamPerson | null;
  // Set when the list covers only the last this-many days.
  window_days: number | null;
}

interface ILivePlayHold {
  id: string;
  payer: ILivestreamPerson;
  host: ILivestreamPerson;
  livestream: { uuid: string; title: string | null; status: string | null };
  source: string;
  receipt: { kind: LivePlayKind; id: string } | null;
  is_sponsor: boolean;
  held: number;
  sponsor_fee_held: number;
  given: number;
  sponsor_fee: number;
  returned: number;
  unpaid: number;
  status: "held" | "settled" | "returned";
  outcome: string | null;
  stuck: boolean;
  returned_by: ILivePlayStaff | null;
  return_reason: string | null;
  created_at: string;
  settled_at: string | null;
  can_return: boolean;
}

interface ILivePlayHoldsPage extends IPaginatedResponse<ILivePlayHold> {
  state: string;
  // Set when the list covers only the last this-many days.
  window_days: number | null;
  summary: {
    open: { count: number; coins: number };
    stuck: { count: number; coins: number; oldest_at: string | null };
  };
}

interface ILivePlayDayRow {
  user: ILivestreamPerson;
  given: number;
  held_now: number;
  give_limit: number;
  left: number;
  received: number;
  receive_limit: number;
  receive_left: number;
  at_give_limit: boolean;
  at_receive_limit: boolean;
  has_override: boolean;
  updated_at: string | null;
}

interface ILivePlayDayPage extends IPaginatedResponse<ILivePlayDayRow> {
  day: string;
  today: string;
  resets_at: string;
  limits: { give: number; receive: number };
}

interface ILivePlayOverride {
  user: ILivestreamPerson;
  give_per_day: number | null;
  receive_per_day: number | null;
  reason: string | null;
  set_by: ILivePlayStaff | null;
  created_at: string;
  updated_at: string;
}

interface ILivePlayOverridesPage extends IPaginatedResponse<ILivePlayOverride> {
  limits: { give: number; receive: number };
}

interface ILivePlaySponsorBase {
  id: string;
  livestream: { uuid: string; title: string | null };
  host: ILivestreamPerson;
  sponsor: ILivestreamPerson;
  status: string;
  held: number;
  given: number;
  fee_paid: number;
  returned: number;
  pair_times: number;
  repeated_pair: boolean;
  created_at: string;
  answered_at: string | null;
}

interface ILivePlayOffer extends ILivePlaySponsorBase {
  up_to: number;
  used_coins: number;
  uses: number;
  open_uses: number;
  receipts: { kind: LivePlayKind; id: string; hold_id: string; hold_status: string }[];
  ended_at: string | null;
}

interface ILivePlayAsk extends ILivePlaySponsorBase {
  room_coins: number;
  host_cut: number;
  for_kind: string;
  for_type: string | null;
  hold_id: string | null;
  hold_status: string | null;
  receipt: { kind: LivePlayKind; id: string } | null;
  expires_at: string;
  used_at: string | null;
}

interface ILivePlaySponsorsPage<T> extends IPaginatedResponse<T> {
  kind: "offers" | "asks";
  pair_rule: { days: number; times: number };
  window_days: number | null;
}

interface ILivePlayPairs {
  rule: { days: number; times: number };
  pairs: {
    sponsor: ILivestreamPerson;
    host: ILivestreamPerson;
    times: number;
    lives: number;
    held: number;
    given: number;
    fee_paid: number;
    first_at: string;
    last_at: string;
  }[];
}

interface ILivePlayPersonReceipt {
  kind: LivePlayKind;
  id: string;
  type: string | null;
  mode: string | null;
  status: string | null;
  state: LivePlayState | null;
  prize_kind: string | null;
  livestream: { uuid: string; title: string | null } | null;
  host: ILivestreamPerson | null;
  answered: number;
  right: number;
  won: number;
  paid: number;
  cancelled: number;
  won_coins: number;
  won_cowries: number;
  created_at: string | null;
}

interface ILivePlayPersonReceipts extends IPaginatedResponse<ILivePlayPersonReceipt> {
  user: ILivestreamPerson;
}

interface IQuestionPack {
  id: string;
  name: string;
  icon: string | null;
  language: string;
  games: string[];
  is_active: boolean;
  position: number;
  created_at: string;
  updated_at: string;
  questions?: number;
  active_questions?: number;
}

interface IPackQuestion {
  id: string;
  text: string;
  options: string[];
  right_index: number;
  seconds: number;
  position: number;
  is_active: boolean;
  created_at: string;
}

interface IQuestionPackDetail extends Omit<IQuestionPack, "questions"> {
  questions: IPackQuestion[];
}

interface ILivePlayHidden {
  field: "photo" | "text";
  round_id: string | null;
  by: { uuid: string; name: string | null } | null;
  at: string;
}
