-- Count plays of the fifth film (film5_play, film5_done). One number per day, nothing about the visitor.
alter table sj.funnel drop constraint funnel_event_check;
alter table sj.funnel add constraint funnel_event_check check (
  event = any (array['landed','placed','opened','stamped','printed','returned','door','film_play','film_done','film2_play','film2_done','film3_play','film3_done','film4_play','film4_done','film5_play','film5_done','museum','exhibit','asked','post_made','post_shared','post_saved','post_caption','card_made','card_shared','card_saved','card_caption','link_fb','link_li','link_x','link_email','link_copy','link_native','jcard_shared','jcard_saved','jcard_copy'])
  or event ~ '^(ex:[a-z]-(18[6-9][0-9]|19[0-9][0-9]|20[0-2][0-9])[a-z]?|pl:[a-z0-9]{1,16}|sh:film[0-9]{0,2}:(card_made|card_shared|card_saved|card_caption|link_fb|link_li|link_x|link_email|link_copy|link_native))$'
);
