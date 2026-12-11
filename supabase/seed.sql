-- DEMO DATA ONLY. Placeholder prices and stock so you can test. Edit or deactivate these in the admin.
insert into public.categories (slug, name, sort_order) values
  ('sea-fish', 'Sea Fish', 1),
  ('freshwater-fish', 'Freshwater Fish', 2),
  ('prawns', 'Prawns', 3),
  ('crabs', 'Crabs', 4),
  ('squid', 'Squid', 5),
  ('other', 'Other Seafood', 6)
on conflict (slug) do nothing;

insert into public.products (slug, name, tamil_name, category_id, price_per_kg, stock_kg, low_stock_kg, is_available, description, cleaning_options, is_demo)
select v.slug, v.name, v.tamil, c.id, v.price, v.stock, 2, v.avail, v.descr, v.clean, true
from (values
  ('vanjaram','Vanjaram (Seer Fish)','வஞ்சிரம்','sea-fish',1000,10,true,'Firm, meaty steaks that suit tawa fry and curry.',array['whole','cleaned','sliced']::text[]),
  ('vavval','Vavval (Pomfret)','வவ்வால்','sea-fish',800,1.5,true,'Soft, mild flesh. Good whole-fried or in a light gravy.',array['whole','cleaned','sliced']::text[]),
  ('sankara','Sankara (Red Snapper)','சங்கரா','sea-fish',600,10,true,'Sweet white flesh with few bones. Works for fry and curry.',array['whole','cleaned','sliced']::text[]),
  ('mathi','Mathi (Sardine)','மத்தி','sea-fish',200,10,true,'Small, rich and everyday. Best fried crisp or in a spicy kulambu.',array['whole','cleaned']::text[]),
  ('prawns','Prawns','இறால்','prawns',500,10,true,'Sold by weight. Ask for them peeled and deveined.',array['whole','cleaned']::text[]),
  ('crab','Crab','நண்டு','crabs',500,0,false,'Fresh sea crab, cut for curry on request.',array['whole','cleaned','custom']::text[]),
  ('squid','Squid','கணவாய்','squid',400,10,true,'Cleaned and cut into rings for fry or masala.',array['whole','cleaned','sliced']::text[])
) as v(slug, name, tamil, cat, price, stock, avail, descr, clean)
join public.categories c on c.slug = v.cat
on conflict (slug) do nothing;
