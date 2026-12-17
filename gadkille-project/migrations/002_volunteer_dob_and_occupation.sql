-- ============================================================================
-- Migration: 002_volunteer_dob_and_occupation.sql
-- Description: Adds date_of_birth, enforces NOT NULL occupation (after updating
--              legacy records with 'Not provided'), and recalculates age.
-- ============================================================================

-- 1. Ensure date_of_birth column exists
ALTER TABLE public.volunteers ADD COLUMN IF NOT EXISTS date_of_birth DATE;

-- 2. Update existing NULL or whitespace-only occupation records with explicit placeholder
UPDATE public.volunteers 
SET occupation = 'Not provided' 
WHERE occupation IS NULL OR TRIM(occupation) = '';

-- 3. Enforce NOT NULL and default on occupation
ALTER TABLE public.volunteers ALTER COLUMN occupation SET DEFAULT 'Not provided';
ALTER TABLE public.volunteers ALTER COLUMN occupation SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'volunteers_occupation_not_blank'
          AND conrelid = 'public.volunteers'::regclass
    ) THEN
        ALTER TABLE public.volunteers
            ADD CONSTRAINT volunteers_occupation_not_blank
            CHECK (BTRIM(occupation) <> '');
    END IF;
END $$;

-- 4. Recalculate and synchronize age based on date_of_birth
UPDATE public.volunteers
SET age = DATE_PART('year', AGE(CURRENT_DATE, date_of_birth))::int
WHERE date_of_birth IS NOT NULL;
