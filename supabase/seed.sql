-- ============================================================================
-- SELLORA Seed Data (supabase/seed.sql)
-- Seeds roles, configurable subscription plans, and 20 original themes
-- ============================================================================

insert into public.roles (id, name, description, permissions) values
  ('owner', 'Store Owner', 'Full access to store operations, billing, and domains', '["*"]'),
  ('admin', 'Store Admin', 'Manage products, orders, themes, and staff', '["catalog:*","orders:*","themes:*","settings:read"]'),
  ('fulfillment', 'Fulfillment Staff', 'Manage inventory and order shipments', '["orders:read","orders:fulfill","inventory:*"]'),
  ('marketer', 'Marketing Manager', 'Manage discounts, pages, and campaigns', '["marketing:*","discounts:*","analytics:read"]')
on conflict (id) do nothing;

insert into public.plans (id, name, monthly_price_cents, annual_price_cents, product_limit, staff_limit, storage_gb, premium_themes_included, custom_domain_included, trial_days, features) values
  ('free', 'Free', 0, 0, 25, 1, 1, false, false, 0, '["1 storefront","5 free themes","COD & manual bank transfer","Basic analytics"]'),
  ('starter', 'Starter', 2900, 2400, 250, 3, 5, false, true, 14, '["Custom domain connection","Discount codes & CSV import","Standard reports","Email support"]'),
  ('business', 'Business', 7900, 6500, 2500, 10, 25, true, true, 14, '["All 20 free & premium themes","JazzCash/Easypaisa/Stripe ready","AI copy & SEO generator","Priority support"]'),
  ('pro', 'Pro', 19900, 16500, 50000, 50, 100, true, true, 14, '["Unlimited collections & pages","Advanced cohort analytics","Dedicated courier rules","SLA & audit logs"]')
on conflict (id) do nothing;

insert into public.themes (id, name, category, tags, price_cents, is_premium, description, accent_color) values
  ('atelier-home', 'Atelier Home', 'home', array['Editorial','Minimal','Lookbook'], 0, false, 'Warm architectural grid with lookbook drawers and fast collection filtering.', '#6D28D9'),
  ('nordic-craft', 'Nordic Craft', 'home', array['Ceramics','Artisan','Clean'], 0, false, 'Minimalist catalog layout built for artisanal makers and small studios.', '#6B3000'),
  ('studio-essentials', 'Studio Essentials', 'fashion', array['Apparel','4-Col Grid','Fast'], 0, false, 'Clean 4-column product grid with sticky filters and fast slide-out cart.', '#4B5563'),
  ('forma-minimal', 'Forma Minimal', 'home', array['Furniture','Wide','Showroom'], 0, false, 'Wide-format furniture showcase with finish swatches and room dimension guides.', '#374151'),
  ('lumen-core', 'Lumen Core', 'electronics', array['Hardware','Starter','Tech'], 0, false, 'Fast technical catalog designed for direct-to-consumer hardware launches.', '#4C1D95'),
  ('verve-runway', 'Verve Runway', 'fashion', array['Runway','Luxury','Size Matrix'], 24000, true, 'High-fashion campaign hero, size-matrix quick-add, and editorial storytelling.', '#111827'),
  ('monolith-tech', 'Monolith Tech', 'electronics', array['Audio','Specs','Dark Accent'], 28000, true, 'Spec comparison tables, hardware configurator blocks, and instant search.', '#1F2937'),
  ('botanica-pure', 'Botanica Pure', 'beauty', array['Wellness','Skincare','Organic'], 19000, true, 'Ingredient accordion tabs, subscription bundles, and shade swatches.', '#006C4A'),
  ('kuro-gallery', 'Kuro Gallery', 'home', array['Lighting','Museum','Gallery'], 32000, true, 'Museum-inspired typography with dark gallery accents and press lookbooks.', '#111827'),
  ('solis-apparel', 'Solis Apparel', 'fashion', array['Resort','Menswear','Lookbook'], 21000, true, 'Full-bleed seasonal lookbooks with outfit pairing and quick-size drawer.', '#904D00'),
  ('mercer-atelier', 'Mercer Atelier', 'fashion', array['Tailoring','Flagship','Bespoke'], 34000, true, 'Refined editorial storefront with made-to-order appointment booking.', '#5B21B6'),
  ('strata-couture', 'Strata Couture', 'fashion', array['Footwear','Leather','Editorial'], 26000, true, 'Split-screen campaign headers with zoomable material texture cards.', '#1F2937'),
  ('waveform-pro', 'Waveform Pro', 'electronics', array['Studio Audio','Pro','Bundles'], 29000, true, 'Acoustic spec callouts, frequency chart blocks, and bundle pricing.', '#6D28D9'),
  ('circuit-field', 'Circuit Field', 'electronics', array['Cameras','Optics','Lightbox'], 25000, true, 'Modular lens comparison grids with sample gallery lightbox support.', '#374151'),
  ('apex-hardware', 'Apex Hardware', 'electronics', array['Workstations','Desk','Kit'], 22000, true, 'Clean modular desk setup builder with one-click kit checkout.', '#0F172A'),
  ('serum-lab', 'Serum Lab', 'beauty', array['Clinical','Routine','Refill'], 23000, true, 'Routine builder steps, clinical trial tables, and refill subscriptions.', '#006C4A'),
  ('flore-apothecary', 'Flore Apothecary', 'beauty', array['Fragrance','Bath','Editorial'], 18000, true, 'Scent pyramid storytelling blocks with sample discovery kit cart upsell.', '#6B3000'),
  ('velvet-pigment', 'Velvet Pigment', 'beauty', array['Cosmetics','Shade Finder'], 21000, true, 'Interactive shade-finder swatches and before/after comparison sliders.', '#7C3AED'),
  ('timber-house', 'Timber House', 'home', array['Architectural','Trade','Nordic'], 27000, true, 'Warm Scandinavian layouts with trade-account quote request forms.', '#904D00'),
  ('terra-table', 'Terra Table', 'home', array['Kitchen','Dining','Culinary'], 19500, true, 'Recipe-linked shoppable grids designed for cookware and ceramic brands.', '#006C4A')
on conflict (id) do nothing;
