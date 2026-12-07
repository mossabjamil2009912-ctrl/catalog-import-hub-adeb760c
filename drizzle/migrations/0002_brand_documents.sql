CREATE TABLE public.brand_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand text NOT NULL,
  doc_type text NOT NULL,
  product text NOT NULL DEFAULT '',
  title text NOT NULL,
  language text NOT NULL DEFAULT 'en',
  url text NOT NULL UNIQUE,
  source_updated text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX brand_documents_brand_type_idx ON public.brand_documents (brand, doc_type);
GRANT SELECT ON public.brand_documents TO anon, authenticated;
GRANT ALL ON public.brand_documents TO service_role;
ALTER TABLE public.brand_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read brand documents" ON public.brand_documents FOR SELECT TO anon, authenticated USING (true);