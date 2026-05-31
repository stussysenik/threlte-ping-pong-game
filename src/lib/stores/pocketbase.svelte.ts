import PocketBase from 'pocketbase';
import { browser } from '$app/environment';

const PB_URL = 'http://127.0.0.1:8090';

let pb = $state<PocketBase | null>(null);
let _isAuthed = $state(false);
let _user = $state<Record<string, any> | null>(null);

function initClient() {
  if (!browser) return;
  pb = new PocketBase(PB_URL);
  pb.authStore.onChange((token, record) => {
    _isAuthed = !!token;
    _user = record;
  });
}

let initialized = false;
if (browser && !initialized) {
  initialized = true;
  initClient();
}

export function getPB() {
  if (!pb) initClient();
  return pb!;
}

export function getIsAuthed() {
  return _isAuthed;
}

export function getUser() {
  return _user;
}

export async function submitScore(data: {
  player_name: string;
  score: number;
  opponent_name: string;
  opponent_score: number;
  mode: string;
  won: boolean;
}) {
  const client = getPB();
  return client.collection('scores').create(data);
}

export async function getLeaderboard(limit = 10) {
  const client = getPB();
  return client.collection('scores').getList(1, limit, {
    sort: '-score',
  });
}

export async function createMatch(data: {
  status: string;
  player1: string;
  player2: string;
  score1: number;
  score2: number;
  mode: string;
  room?: string;
}) {
  const client = getPB();
  return client.collection('matches').create(data);
}

export function subscribeToRoom(room: string, callback: (data: any) => void) {
  const client = getPB();
  return client.collection('matches').subscribe('*', (e) => {
    if (e.record.room === room) callback(e);
  });
}
