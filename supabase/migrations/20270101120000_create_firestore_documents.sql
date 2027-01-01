create table if not exists public.firestore_documents (
  path text primary key,
  collection_name text not null,
  document_id text not null,
  parent_path text,
  data jsonb not null,
  migrated_at timestamptz not null default now()
);

create index if not exists firestore_documents_collection_name_idx
  on public.firestore_documents (collection_name);

create index if not exists firestore_documents_parent_path_idx
  on public.firestore_documents (parent_path);

alter table public.firestore_documents enable row level security;

grant all on table public.firestore_documents to service_role;
