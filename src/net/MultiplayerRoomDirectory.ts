import { CloudAuthService } from '../core/CloudAuthService';
import { getSupabaseClient } from '../core/SupabaseClient';
import { normalizeRoomCode, type ActiveRoomRecord } from './MultiplayerProtocol';

const ACTIVE_ROOM_TTL_MS = 10 * 60 * 1000;

/** Lists currently active multiplayer rooms from the Supabase `ase_rooms` directory. */
export async function listActiveRooms(): Promise<ActiveRoomRecord[]> {
  const sb = getSupabaseClient();
  if (!sb) return [];
  const cutoff = new Date(Date.now() - ACTIVE_ROOM_TTL_MS).toISOString();
  const { data, error } = await sb
    .from('ase_rooms')
    .select('room_code, host_name, room_name, ws_url, player_count, max_players, last_heartbeat')
    .eq('is_active', true)
    .gte('last_heartbeat', cutoff)
    .order('last_heartbeat', { ascending: false })
    .limit(20);
  if (error || !data) return [];
  return data as ActiveRoomRecord[];
}

/** Publishes or refreshes a hosted multiplayer room entry in Supabase. */
export async function publishHostedRoom(
  roomCode: string,
  roomName: string,
  wsUrl: string,
  hostName: string,
  playerCount: number,
): Promise<void> {
  const sb = getSupabaseClient();
  const user = CloudAuthService.getUser();
  if (!sb || !user) return;
  await sb.from('ase_rooms').upsert(
    {
      room_code: normalizeRoomCode(roomCode),
      host_user_id: user.id,
      host_name: hostName.slice(0, 40) || 'Host',
      room_name: roomName.slice(0, 48) || roomCode,
      ws_url: wsUrl.slice(0, 200),
      player_count: Math.max(1, playerCount),
      max_players: 8,
      is_active: true,
      last_heartbeat: new Date().toISOString(),
    },
    { onConflict: 'room_code' },
  );
}

/** Removes a hosted multiplayer room entry when the host leaves or disconnects. */
export async function unpublishHostedRoom(roomCode: string): Promise<void> {
  const sb = getSupabaseClient();
  const user = CloudAuthService.getUser();
  if (!sb || !user) return;
  await sb
    .from('ase_rooms')
    .delete()
    .eq('room_code', normalizeRoomCode(roomCode))
    .eq('host_user_id', user.id);
}
