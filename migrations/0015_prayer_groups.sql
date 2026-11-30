-- 그룹 기도방: 목장·셀처럼 방에 들어온 사람이 각자 기도제목을 올리고 서로 함께 기도한다.
-- 방 기도제목 = prayers.group_id 가 있는 기도제목. 방 사람들은 그 기도제목의 참여자(prayer_participants)로 자동 등록된다
-- (홈·기도 체크·매일 알림·작은 창이 그대로 동작). 방에 나가면 그 방 기도제목 참여가 끝나고, 내가 올린 기도제목은 방에서 내려간다.
-- D1 콘솔은 한 줄 입력이라 아래 다섯 문장을 한 줄씩 실행하면 된다.
create table if not exists prayer_groups (id text primary key, owner_id text not null references users(id), name text not null check (length(name) between 1 and 30), description text check (description is null or length(description) <= 200), invite_token text not null unique, status text not null default 'ACTIVE' check (status in ('ACTIVE','CLOSED')), created_at text not null default (datetime('now')), updated_at text not null default (datetime('now')));
create table if not exists prayer_group_members (group_id text not null references prayer_groups(id), user_id text not null references users(id), role text not null default 'MEMBER' check (role in ('LEADER','MEMBER')), status text not null default 'ACTIVE' check (status in ('ACTIVE','LEFT','REMOVED')), joined_at text not null default (datetime('now')), left_at text, primary key (group_id, user_id));
create index if not exists group_members_user_idx on prayer_group_members(user_id, status);
alter table prayers add column group_id text references prayer_groups(id);
create index if not exists prayers_group_idx on prayers(group_id);
