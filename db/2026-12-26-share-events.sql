-- Count sharing: museum posts, film pictures, link buttons and the journey card.
-- One number per day per event, nothing about the visitor. Each is counted once per visit.
alter table sj.funnel drop constraint funnel_event_check;
alter table sj.funnel add constraint funnel_event_check check (
  event = any (array['landed','placed','opened','stamped','printed','returned','door','film_play','film_done','film2_play','film2_done','film3_play','film3_done','museum','exhibit','asked','post_made','post_shared','post_saved','post_caption','card_made','card_shared','card_saved','card_caption','link_fb','link_li','link_x','link_email','link_copy','link_native','jcard_shared','jcard_saved','jcard_copy'])
  or event ~ '^(ex:[a-z]-(18[6-9][0-9]|19[0-9][0-9]|20[0-2][0-9])[a-z]?|pl:[a-z0-9]{1,16})$'
);
