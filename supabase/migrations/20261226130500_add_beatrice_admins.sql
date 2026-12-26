-- Grant admin role to beatriceadowe@gmail.com and beatricerm@proton.me
-- Also restore role assignment inside handle_new_user() so beatricerm@proton.me gets admin on signup.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  admin_emails text[] := ARRAY[
    'leroizovizo@gmail.com',
    'beatriceadowe@gmail.com',
    'beatricerm@proton.me'
  ];
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url, bio, country, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', ''),
    NEW.raw_user_meta_data ->> 'avatar_url',
    NEW.raw_user_meta_data ->> 'bio',
    NEW.raw_user_meta_data ->> 'country',
    NEW.raw_user_meta_data ->> 'phone_number'
  )
  ON CONFLICT (id) DO NOTHING;

  IF lower(COALESCE(NEW.email, '')) = ANY(admin_emails) THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'admin'::public.app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  ELSE
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'member'::public.app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

ALTER FUNCTION public.handle_new_user() SET row_security = off;

-- Grant admin role to any matching existing user
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role
FROM auth.users
WHERE lower(email) = ANY(ARRAY[
  'beatriceadowe@gmail.com',
  'beatricerm@proton.me'
])
ON CONFLICT (user_id, role) DO NOTHING;
