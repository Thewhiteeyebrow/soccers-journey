-- Count the third film, A sport you grow old in.
alter table sj.funnel drop constraint funnel_event_check;
alter table sj.funnel add constraint funnel_event_check check (
  event = any (array['landed','placed','opened','stamped','printed','returned','door','film_play','film_done','film2_play','film2_done','film3_play','film3_done','museum','exhibit','asked'])
  or event ~ '^(ex:[a-z]-(18[6-9][0-9]|19[0-9][0-9]|20[0-2][0-9])[a-z]?|pl:[a-z0-9]{1,16})$'
);
