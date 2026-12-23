-- What one trace of the frames app says, as one row: the frames One queued into its SurfaceTexture, those a frame of the
-- window drew and those none did, how old each was when it was drawn and when the display showed it, the window's frames
-- the display showed, those of them that brought a new frame of One's and those that waited there behind another, and
-- what a second cost the main and render threads.
create view app as select upid, pid from process where name = 'dev.one.repro.frames.VARIANT';
create view app_slice as
  select slice.ts, slice.dur, slice.name, slice.depth, thread.name as thread, thread.is_main_thread as main
  from slice join thread_track on slice.track_id = thread_track.id join thread using (utid) join app using (upid);
create table syncs as
  select ts, dur, row_number() over (order by ts) as place from app_slice where thread = 'RenderThread' and name = 'syncFrameState';
-- the frames of the main thread, which an app behind another goes on having with no window frame to sync; the trace's
-- last 30 ms stay out, whose events not every processor has written
create view span as
  select min(ts) as first, max(ts) as last from app_slice
  where main and name glob 'Choreographer#doFrame*' and ts < (select end_ts from trace_bounds) - 30000000;
-- a draw the trace ends in has no duration of its own
create view draws as
  select ts, iif(dur < 0, (select end_ts from trace_bounds) - ts, dur) as dur, cast(substr(name, length('DrawFrames ') + 1) as int) as vsync
  from app_slice where thread = 'RenderThread' and name glob 'DrawFrames *';
-- a SurfaceTexture's counter is written as a frame is queued into it, the count kept where it replaced the one waiting,
-- and again, one lower, as a waiting frame is taken
create table queue as
  select c.ts, c.track_id, c.value as waiting, c.value = 0 or c.value < lag(c.value, 1, c.value) over step as took, row_number() over step as place
  from counter c join counter_track t on c.track_id = t.id, app
  where t.name glob 'SurfaceTexture-*-' || app.pid || '-*' and c.ts >= (select first from span) - 4000000 and c.ts <= (select last from span) + 4000000
  window step as (partition by c.track_id order by c.ts);
-- a draw takes every frame that waits and keeps the last; the trace's first event may take a frame queued before it. A
-- draw is told by its start: a phone that adds frames under a finger names each of their draws DrawFrames -1
create table pictures as
  select take.track_id, draws.vsync, max(take.ts) as ts
  from queue take join draws on take.ts between draws.ts and draws.ts + draws.dur
  where take.took and take.place > 1
  group by take.track_id, draws.ts;
create view display_frame as
  select display_frame_token as token, ts + dur as presented
  from actual_frame_timeline_slice where surface_frame_token is null or surface_frame_token = 0;
create table shown as
  select actual.surface_frame_token as vsync, actual.jank_type as jank, display_frame.presented
  from actual_frame_timeline_slice actual join app using (upid) join span left join display_frame on display_frame.token = actual.display_frame_token
  where actual.present_type != 'Dropped Frame' and actual.ts between span.first and span.last;
create table ages as
  select vsync, ts as drawn,
    (select max(frame.ts) from queue frame where frame.track_id = pictures.track_id and not frame.took and frame.ts < pictures.ts) as queued
  from pictures;
create table displayed as select shown.presented - ages.queued as age from ages join shown using (vsync) where shown.presented is not null;
create view busy as
  select thread.is_main_thread as main, thread.name as thread, sum(state.dur) as dur
  from thread_state state join thread using (utid) join app using (upid), span
  where state.state = 'Running' and state.ts between span.first and span.last and (thread.is_main_thread or thread.name = 'RenderThread')
  group by thread.utid;
select
  ((select last - first from span) / 1e9) as seconds,
  (select count(*) from queue where not took) as queued,
  (select count(*) from pictures) as drawn,
  (select count(*) from queue where not took) - (select count(*) from pictures)
    - (select sum(waiting) from queue where (track_id, place) in (select track_id, max(place) from queue group by track_id)) as lost,
  (select count(*) from syncs) as synced,
  (select count(distinct track_id) from queue) as textures,
  (select (drawn - queued) / 1e6 from ages order by drawn - queued limit 1 offset (select count(*) / 2 from ages)) as age,
  (select age / 1e6 from displayed order by age limit 1 offset (select count(*) / 2 from displayed)) as to_display,
  (select count(distinct vsync) from shown where vsync in (select vsync from pictures)) as shown,
  (select count(*) from shown) as window_frames,
  (select count(*) from shown where jank glob '*Stuffing*') as behind_another,
  (select count(*) from shown where jank glob '*App Deadline Missed*') as late,
  (select dur / 1e6 from busy where main) as main_ms,
  (select dur / 1e6 from busy where not main order by dur desc limit 1) as render_ms,
  (select group_concat(mark, '') from (
    select case when exists (select 1 from pictures where pictures.ts between syncs.ts and syncs.ts + syncs.dur) then 'T' else '.' end as mark
    from syncs where place <= 120 order by place)) as strip;
