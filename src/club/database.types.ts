// Made by `npm run types` from supabase/migrations. Don’t edit it by hand.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      athlete_access: {
        Row: { athlete_id: string; user_id: string; relation: Database['public']['Enums']['athlete_relation']; created_at: string }
        Insert: { athlete_id: string; user_id: string; relation: Database['public']['Enums']['athlete_relation']; created_at?: string }
        Update: { athlete_id?: string; user_id?: string; relation?: Database['public']['Enums']['athlete_relation']; created_at?: string }
        Relationships: [
          { foreignKeyName: 'athlete_access_athlete_id_fkey'; columns: ['athlete_id']; isOneToOne: false; referencedRelation: 'athletes'; referencedColumns: ['id'] },
        ]
      }
      athletes: {
        Row: { id: string; club_id: string; team_id: string | null; first_name: string; last_name: string; jersey: string | null; position: Database['public']['Enums']['court_position']; grad_year: number | null; height: string | null; contact_email: string | null; share_id: string; created_at: string }
        Insert: { id?: string; club_id: string; team_id?: string | null; first_name: string; last_name: string; jersey?: string | null; position: Database['public']['Enums']['court_position']; grad_year?: number | null; height?: string | null; contact_email?: string | null; share_id?: string; created_at?: string }
        Update: { id?: string; club_id?: string; team_id?: string | null; first_name?: string; last_name?: string; jersey?: string | null; position?: Database['public']['Enums']['court_position']; grad_year?: number | null; height?: string | null; contact_email?: string | null; share_id?: string; created_at?: string }
        Relationships: [
          { foreignKeyName: 'athletes_club_id_fkey'; columns: ['club_id']; isOneToOne: false; referencedRelation: 'clubs'; referencedColumns: ['id'] },
          { foreignKeyName: 'athletes_team_id_club_id_fkey'; columns: ['team_id', 'club_id']; isOneToOne: false; referencedRelation: 'teams'; referencedColumns: ['id', 'club_id'] },
        ]
      }
      club_members: {
        Row: { club_id: string; user_id: string; role: Database['public']['Enums']['staff_role']; created_at: string }
        Insert: { club_id: string; user_id: string; role: Database['public']['Enums']['staff_role']; created_at?: string }
        Update: { club_id?: string; user_id?: string; role?: Database['public']['Enums']['staff_role']; created_at?: string }
        Relationships: [
          { foreignKeyName: 'club_members_club_id_fkey'; columns: ['club_id']; isOneToOne: false; referencedRelation: 'clubs'; referencedColumns: ['id'] },
        ]
      }
      clubs: {
        Row: { id: string; name: string; brand_color: string; logo_path: string | null; created_at: string }
        Insert: { id?: string; name: string; brand_color?: string; logo_path?: string | null; created_at?: string }
        Update: { id?: string; name?: string; brand_color?: string; logo_path?: string | null; created_at?: string }
        Relationships: [
        ]
      }
      consents: {
        Row: { id: string; athlete_id: string; granted_by: string | null; wording_version: string; granted_at: string; revoked_at: string | null }
        Insert: { id?: string; athlete_id: string; granted_by?: string | null; wording_version: string; granted_at?: string; revoked_at?: string | null }
        Update: { id?: string; athlete_id?: string; granted_by?: string | null; wording_version?: string; granted_at?: string; revoked_at?: string | null }
        Relationships: [
          { foreignKeyName: 'consents_athlete_id_fkey'; columns: ['athlete_id']; isOneToOne: false; referencedRelation: 'athletes'; referencedColumns: ['id'] },
        ]
      }
      invites: {
        Row: { id: string; club_id: string; athlete_id: string | null; staff_role: Database['public']['Enums']['staff_role'] | null; relation: Database['public']['Enums']['athlete_relation'] | null; token_hash: string; created_by: string | null; expires_at: string; used_at: string | null; created_at: string }
        Insert: { id?: string; club_id: string; athlete_id?: string | null; staff_role?: Database['public']['Enums']['staff_role'] | null; relation?: Database['public']['Enums']['athlete_relation'] | null; token_hash: string; created_by?: string | null; expires_at?: string; used_at?: string | null; created_at?: string }
        Update: { id?: string; club_id?: string; athlete_id?: string | null; staff_role?: Database['public']['Enums']['staff_role'] | null; relation?: Database['public']['Enums']['athlete_relation'] | null; token_hash?: string; created_by?: string | null; expires_at?: string; used_at?: string | null; created_at?: string }
        Relationships: [
          { foreignKeyName: 'invites_athlete_id_fkey'; columns: ['athlete_id']; isOneToOne: false; referencedRelation: 'athletes'; referencedColumns: ['id'] },
          { foreignKeyName: 'invites_club_id_fkey'; columns: ['club_id']; isOneToOne: false; referencedRelation: 'clubs'; referencedColumns: ['id'] },
        ]
      }
      reels: {
        Row: { id: string; athlete_id: string; season: string; status: Database['public']['Enums']['reel_status']; video_url: string | null; clip_plan: Json; created_by: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; athlete_id: string; season: string; status?: Database['public']['Enums']['reel_status']; video_url?: string | null; clip_plan?: Json; created_by?: string | null; created_at?: string; updated_at?: string }
        Update: { id?: string; athlete_id?: string; season?: string; status?: Database['public']['Enums']['reel_status']; video_url?: string | null; clip_plan?: Json; created_by?: string | null; created_at?: string; updated_at?: string }
        Relationships: [
          { foreignKeyName: 'reels_athlete_id_fkey'; columns: ['athlete_id']; isOneToOne: false; referencedRelation: 'athletes'; referencedColumns: ['id'] },
        ]
      }
      teams: {
        Row: { id: string; club_id: string; name: string; season: string; created_at: string }
        Insert: { id?: string; club_id: string; name: string; season: string; created_at?: string }
        Update: { id?: string; club_id?: string; name?: string; season?: string; created_at?: string }
        Relationships: [
          { foreignKeyName: 'teams_club_id_fkey'; columns: ['club_id']; isOneToOne: false; referencedRelation: 'clubs'; referencedColumns: ['id'] },
        ]
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      accept_invite: { Args: { token: string }; Returns: Json }
      approve_reel: { Args: { reel: string; seen_url: string }; Returns: undefined }
      athlete_family: { Args: { athlete: string }; Returns: { user_id: string; relation: Database['public']['Enums']['athlete_relation']; email: string }[] }
      club_staff: { Args: { club: string }; Returns: { user_id: string; role: Database['public']['Enums']['staff_role']; email: string }[] }
      create_club: { Args: { club_name: string }; Returns: string }
      get_public_profile: { Args: { share: string }; Returns: Json }
      invite_family: { Args: { athlete: string; as_relation: Database['public']['Enums']['athlete_relation'] }; Returns: string }
      invite_staff: { Args: { club: string; as_role: Database['public']['Enums']['staff_role'] }; Returns: string }
      is_athlete_staff: { Args: { athlete: string }; Returns: boolean }
      is_director: { Args: { club: string }; Returns: boolean }
      is_family: { Args: { athlete: string }; Returns: boolean }
      is_guardian: { Args: { athlete: string }; Returns: boolean }
      is_staff: { Args: { club: string }; Returns: boolean }
      set_consent: { Args: { athlete: string; allow: boolean; wording: string }; Returns: undefined }
    }
    Enums: {
      athlete_relation: 'guardian' | 'athlete'
      court_position: 'S' | 'OH' | 'MB' | 'OPP' | 'L'
      reel_status: 'draft' | 'in_review' | 'approved'
      staff_role: 'director' | 'coach'
    }
    CompositeTypes: { [_ in never]: never }
  }
}
