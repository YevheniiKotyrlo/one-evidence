-- What an app did over one trace, taken behind the home screen or once it shows again: the frame callbacks its main
-- thread ran, the frames One queued and the frames its window drew, in the trace's first and last whole second. A
-- frame queued is traced twice, one queueBuffer inside the other.
create view app as select upid, pid from process where name = 'dev.one.repro.frames.VARIANT';
create table did as
  select slice.ts - trace_bounds.start_ts as at, slice.name, thread.is_main_thread as main, thread.name as thread
  from slice join thread_track on slice.track_id = thread_track.id join thread using (utid) join app using (upid)
    left join slice as around on slice.parent_id = around.id, trace_bounds
  where slice.name glob 'Choreographer#doFrame*' or slice.name glob 'DrawFrame*' or slice.name = 'queueBuffer' and around.name is not 'queueBuffer';
create table second as select 'first' as which, 0 as low, 1000000000 as high union all
  select 'last', end_ts - start_ts - 1000000000, end_ts - start_ts from trace_bounds;
select which,
  sum(main and name glob 'Choreographer#doFrame*') as callbacks,
  sum(name = 'queueBuffer' and thread != 'RenderThread') as queued,
  sum(name glob 'DrawFrame*' and thread = 'RenderThread') as window_frames
from second left join did on at >= low and at < high group by which order by low;
