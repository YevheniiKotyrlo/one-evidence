-- What steps.mjs follows each picture of One's by, from the frame callback that made it to the display, a row each:
--   callback   a frame callback of the main thread: `flag` is the time its vsync gave it, `key` Android's deadline for
--              its frame
--   acquire    another thread, a shader's worker, takes a buffer to draw the next picture into
--   handed     the main thread wakes that thread, in a trace that says who woke whom
--   queue      a picture waits in a view's SurfaceTexture; `flag` says the main thread queued it
--   take       a draw takes the one that waits
--   draw       a draw of the window, with its vsync
--   shown      the display shows a vsync's window frame
create view app as select upid, pid from process where name = 'dev.one.repro.frames.VARIANT';
create table app_slice as
  select slice.ts, slice.dur, slice.name, thread.utid, thread.name as thread, thread.is_main_thread as main
  from slice join thread_track on slice.track_id = thread_track.id join thread using (utid) join app using (upid)
  where slice.name glob 'Choreographer#doFrame *' or slice.name glob 'DrawFrames *' or slice.name in ('AcquireNextImageKHR', 'queueBuffer');
create table worker as select distinct utid from app_slice where name = 'AcquireNextImageKHR' and thread != 'RenderThread' and not main;
create table step as
  select c.ts, c.track_id, c.value, lag(c.value) over (partition by c.track_id order by c.ts) as before
  from counter c join counter_track t on c.track_id = t.id, app where t.name glob 'SurfaceTexture-*-' || app.pid || '-*';
create view display_frame as
  select display_frame_token as token, ts + dur as presented
  from actual_frame_timeline_slice where surface_frame_token is null or surface_frame_token = 0;
select kind, (at - start_ts) / 1e6 as at, (until - start_ts) / 1e6 as until, key, flag from (
  select 'callback' as kind, slice.ts as at, slice.ts + slice.dur as until, (min(expected.ts + expected.dur) - (select start_ts from trace_bounds)) / 1e6 as key, (min(expected.ts) - (select start_ts from trace_bounds)) / 1e6 as flag
    from app_slice slice join expected_frame_timeline_slice expected
      on expected.surface_frame_token = cast(substr(slice.name, length('Choreographer#doFrame ') + 1) as int) join app using (upid)
    where slice.main and slice.name glob 'Choreographer#doFrame *' and slice.dur > 0 group by slice.ts
  union all select 'acquire', ts, ts, null, null from app_slice join worker using (utid) where name = 'AcquireNextImageKHR'
  union all select 'handed', state.ts, state.ts, null, null
    from thread_state state join worker using (utid) join thread waker on waker.utid = state.waker_utid join app on app.upid = waker.upid
    where waker.is_main_thread
  union all select iif(value = 0 or value < before, 'take', 'queue'), ts, ts, track_id, null from step where before is not null
  union all select 'main', ts, ts + dur, null, null from app_slice where main and name = 'queueBuffer'
  union all select 'draw', ts, ts + dur, cast(substr(name, length('DrawFrames ') + 1) as int), null
    from app_slice where thread = 'RenderThread' and name glob 'DrawFrames *' and dur > 0
  union all select 'shown', display_frame.presented, display_frame.presented, actual.surface_frame_token, null
    from actual_frame_timeline_slice actual join app using (upid) join display_frame on display_frame.token = actual.display_frame_token
    where actual.present_type != 'Dropped Frame' and actual.ts < (select end_ts from trace_bounds) - 60000000
), trace_bounds order by at;
