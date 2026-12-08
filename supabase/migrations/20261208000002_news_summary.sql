-- a short summary for each headline, shown when a headline is tapped
alter table public.news add column if not exists summary text;
