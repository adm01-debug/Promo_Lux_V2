CREATE OR REPLACE FUNCTION public.validate_company_rating()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$ BEGIN IF NEW.rating IS NOT NULL AND (NEW.rating < 0 OR NEW.rating > 5) THEN RAISE EXCEPTION 'rating must be between 0 and 5, got %', NEW.rating; END IF; IF NEW.review_count IS NOT NULL AND NEW.review_count < 0 THEN RAISE EXCEPTION 'review_count must be >= 0, got %', NEW.review_count; END IF; RETURN NEW; END; $function$
