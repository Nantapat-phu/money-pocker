-- First sign-in: a profile, two empty accounts and the starter categories.
create schema if not exists private;

create function private.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, display_name)
  values (new.id, coalesce(nullif(left(new.raw_user_meta_data ->> 'full_name', 60), ''), 'You'));
  insert into public.accounts (user_id, name, kind, is_main) values (new.id, 'Everyday', 'bank', true), (new.id, 'Cash', 'cash', false);
  insert into public.categories (user_id, name, emoji, description, kind, necessity)
  select new.id, c.name, c.emoji, c.description, c.kind, c.necessity from (values
    ('Food', '🍜', 'Everyday meals and groceries.', 'expense', 'need'),
    ('Rent', '🏠', 'Your room, paid on day 1 each month.', 'expense', 'need'),
    ('Utilities', '💡', 'Power and water bills.', 'expense', 'need'),
    ('Transport', '🛵', 'BTS, bus and motorbike taxi.', 'expense', 'need'),
    ('Phone', '📱', 'Your monthly phone bill.', 'expense', 'need'),
    ('Personal care', '🧴', 'Haircuts, skincare, soap and shampoo.', 'expense', 'need'),
    ('Installments', '💳', 'Things you pay for month by month.', 'expense', 'need'),
    ('Health', '💊', 'Medicine, doctor, dentist and gym.', 'expense', 'need'),
    ('Education', '📚', 'Tuition, textbooks, printing and exams.', 'expense', 'need'),
    ('Home', '🧺', 'Laundry, cleaning and things for your room.', 'expense', 'need'),
    ('Pets', '🐱', 'Food, litter and the vet.', 'expense', 'need'),
    ('Family and giving', '🙏', 'Money for family, merit, donations and gifts.', 'expense', 'need'),
    ('Shopping', '🛍️', 'Clothes, shoes, gadgets, toys. Things that can wait.', 'expense', 'want'),
    ('Entertainment', '🎬', 'Cinema, concerts and meals out with friends.', 'expense', 'want'),
    ('Drinks', '🧋', 'Coffee, tea, bubble tea and bottled drinks.', 'expense', 'want'),
    ('Subscriptions', '📺', 'Music, video and cloud plans. Only your share counts.', 'expense', 'want'),
    ('Travel', '✈️', 'Flights, hotels and trips away.', 'expense', 'want'),
    ('Allowance', '👛', 'Money from home each month.', 'income', null),
    ('Wages', '💼', 'Pay from work, part-time or full-time.', 'income', null),
    ('Gift', '🎁', 'Money people give you. You do not pay it back.', 'income', null),
    ('Other', '🪙', 'Money in that fits nowhere else, like a refund.', 'income', null)
  ) as c (name, emoji, description, kind, necessity);
  return new;
end $$;
revoke execute on function private.handle_new_user() from public;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.handle_new_user();
