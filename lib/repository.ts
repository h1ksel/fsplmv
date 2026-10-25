import type { TournamentRepository } from "@/types";
import { demoRepository } from "./demo-repository";
import { supabaseRepository } from "./supabase-repository";
import { isSupabaseConfigured } from "./supabase/client";

export const repository: TournamentRepository = isSupabaseConfigured ? supabaseRepository : demoRepository;
