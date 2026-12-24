-- What window.mjs follows each window frame of a page by, a row each: the vsync its frame callback was given, when the
-- display showed it, and how far the app says its motion was from that vsync, 0 where it says nothing.
create table app as select upid from process where name = 'dev.one.repro.frames.VARIANT';
create table shown_frame as
  select display_frame_token as token, max(ts + dur) as shown from actual_frame_timeline_slice
  where surface_frame_token is null or surface_frame_token = 0 group by display_frame_token;
create table told as
  select counter.ts, value from counter join process_counter_track track on counter.track_id = track.id join app using (upid)
  where track.name = 'motion';
create table window_frame as
select min(expected.ts) as vsync, min(shown) as shown
from actual_frame_timeline_slice actual join app using (upid)
  join expected_frame_timeline_slice expected on expected.surface_frame_token = actual.surface_frame_token and expected.upid = actual.upid
  join shown_frame on shown_frame.token = actual.display_frame_token
where actual.present_type != 'Dropped Frame' group by expected.surface_frame_token;
select (vsync - start_ts) / 1e6 as vsync, (shown - start_ts) / 1e6 as shown,
  coalesce((select value from told where told.ts >= window_frame.vsync order by told.ts limit 1), 0) / 1e3 as ahead
from window_frame, trace_bounds order by window_frame.shown;
