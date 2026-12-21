alter table public.products
  add column if not exists colors jsonb default '[]'::jsonb,
  add column if not exists video_url text,
  add column if not exists spin_images text[] default '{}';

-- Пример (подставьте свой id и ссылки на фото):
-- update public.products set
--   colors = '[{"name":"Black","images":["https://.../black-1.jpg","https://.../black-2.jpg"]},
--              {"name":"Lime","images":["https://.../lime-1.jpg"]}]',
--   video_url = 'https://www.youtube.com/watch?v=XXXXXXXXXXX',
--   spin_images = array['https://.../angle-1.jpg','https://.../angle-2.jpg']
-- where id = 1;
