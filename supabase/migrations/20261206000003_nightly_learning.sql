-- the ranker now relearns every weeknight too, this tells those refits apart from the weekly promotion check
alter table public.model_versions add column if not exists mode text not null default 'weekly';
