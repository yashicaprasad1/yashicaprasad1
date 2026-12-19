CREATE TABLE public.video_channel_cache (channel_id text PRIMARY KEY CHECK (channel_id IN ('UCrp_UI8XtuYfpiqluWLD7Lw','UCIALMKvObZNtJ6AmdCLP7Lg','UCEAZeUIeJs0IjQiqTCdVSIg','UChqUTb7kYRX8-EiaN3XFrSQ')), items jsonb NOT NULL CHECK (jsonb_typeof(items) = 'array' AND jsonb_array_length(items) BETWEEN 1 AND 30), fetched_at timestamptz NOT NULL);
GRANT SELECT ON public.video_channel_cache TO anon, authenticated;
GRANT ALL ON public.video_channel_cache TO service_role;
ALTER TABLE public.video_channel_cache ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public video listings" ON public.video_channel_cache FOR SELECT TO anon, authenticated USING (true);