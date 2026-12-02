export type ParticipantStatus = "pending" | "approved" | "rejected";
export type PledgeStatus = "pledged" | "planted";
export type CampaignState = "draft" | "active" | "paused" | "closed";

export interface CampaignStats {
  campaign_name: string;
  campaign_status: CampaignState;
  campaign_goal: number;
  participants: number;
  trees_pledged: number;
  trees_planted: number;
  updated_at: string;
}

export interface CampaignSettings {
  id: number;
  campaign_name: string;
  campaign_description: string;
  campaign_goal: number;
  max_tree_pledges: number;
  campaign_status: CampaignState;
  start_date: string | null;
  end_date: string | null;
  default_planting_project: string;
  retention_days: number;
  updated_at: string;
}

export interface TreePledge {
  id: string;
  participant_id: string;
  status: PledgeStatus;
  pledged_at: string;
  pledged_by: string | null;
  planted_at: string | null;
  planting_location: string | null;
  planting_project: string | null;
  evidence_path: string | null;
  planting_recorded_at: string | null;
  planting_recorded_by: string | null;
  certificate_number: string | null;
  certificate_sent_at: string | null;
}

export interface Participant {
  id: string;
  reference: string;
  first_name: string;
  last_name: string;
  email: string;
  age_confirmed: boolean;
  photo_marketing_consent: boolean;
  photo_path: string | null;
  status: ParticipantStatus;
  rejection_reason: string | null;
  created_at: string;
  approved_at: string | null;
  rejected_at: string | null;
  reviewed_by: string | null;
  confirmation_email_sent_at: string | null;
  approval_email_sent_at: string | null;
  tree_pledges?: TreePledge[] | TreePledge | null;
}

export function pledgeOf(p: Participant): TreePledge | null {
  const tp = p.tree_pledges;
  if (!tp) return null;
  return Array.isArray(tp) ? (tp[0] ?? null) : tp;
}

export function computeProgress(stats: Pick<CampaignStats, "trees_pledged" | "campaign_goal">) {
  if (!stats.campaign_goal || stats.campaign_goal <= 0) return 0;
  return Math.min(100, Math.max(0, (stats.trees_pledged / stats.campaign_goal) * 100));
}
