-- ============================================================================
-- Seed Data: DishaEnterprises Initial 7 Categories, Starter Products & Settings
-- Note: Replace placeholder contact details via Admin -> Website Settings.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Default Site Settings (Configurable from /admin/settings)
-- ----------------------------------------------------------------------------
INSERT INTO public.site_settings (
  singleton_key,
  company_name,
  logo_url,
  announcement_text,
  contact_number,
  whatsapp_number,
  email,
  address,
  city,
  state,
  pincode,
  google_maps_embed_url,
  business_hours,
  about_intro,
  about_values,
  social_links,
  footer_content
)
VALUES (
  'default',
  'DishaEnterprises',
  NULL,
  'Agricultural Drip Irrigation Components, Fittings & Black Ghadi Pipe — Direct Requirement & Bulk Enquiry Platform',
  '+91 98000 00000',
  '+91 98000 00000',
  'enquiries@dishaenterprises.example.com',
  'Industrial & Agri Supply Zone (Configure Real Business Address in Admin Settings)',
  'District / City (Configure in Admin)',
  'State (Configure in Admin)',
  '000000',
  NULL,
  'Monday – Saturday: 9:00 AM – 6:30 PM IST',
  'DishaEnterprises supplies essential drip irrigation components, precision lateral fittings, and black agricultural lay-flat Ghadi pipes built for reliable field distribution. Configure your complete company overview from the Admin Website Settings panel.',
  '[
    {
      "title": "Consistent Component Fit",
      "description": "Carefully curated connectors, grommets, take-offs, end caps, punches, stakes, and black Ghadi pipes designed to work cleanly together in field installations."
    },
    {
      "title": "Streamlined Bulk & Retail Enquiries",
      "description": "Dealers, irrigation installers, and farmers can select multiple products with exact sizes and quantities in a single requirement submission."
    },
    {
      "title": "Responsive Owner Coordination",
      "description": "Every submitted requirement receives a reference number and routes directly to our team for prompt quotation and dispatch planning."
    }
  ]'::jsonb,
  '{
    "facebook": "",
    "instagram": "",
    "youtube": "",
    "linkedin": ""
  }'::jsonb,
  'DishaEnterprises supplies precision drip irrigation fittings, accessories, and black Ghadi lay-flat pipes for modern agricultural water management.'
)
ON CONFLICT (singleton_key) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. Initial Seven Product Categories
-- ----------------------------------------------------------------------------
INSERT INTO public.categories (name, slug, description, image_url, sort_order, is_active)
VALUES
  (
    'Connectors & Fittings',
    'connectors-fittings',
    'Barbed tee connectors, 90-degree elbow connectors, straight joiners, reducers, and couplers for lateral drip irrigation networks.',
    '/images/cat-connectors-fittings.jpg',
    1,
    true
  ),
  (
    'Grommet',
    'grommet',
    'Flexible rubber grommet seals engineered for leak-resistant sub-main to take-off connections across PVC and HDPE mainlines.',
    '/images/cat-grommet.jpg',
    2,
    true
  ),
  (
    'Take-off',
    'take-off',
    'Barbed start take-off connectors that link sub-main supply lines cleanly to 12mm, 16mm, and 20mm drip lateral lines.',
    '/images/cat-takeoff.jpg',
    3,
    true
  ),
  (
    'End Cap',
    'end-cap',
    'Figure-8 lateral line end stops and barbed end caps for secure drip line termination and quick line flushing.',
    '/images/cat-end-cap.jpg',
    4,
    true
  ),
  (
    'Punch',
    'punch',
    'Ergonomic lateral hole punch tools for clean, accurate perforation of drip pipes and sub-main lines before fitting insertion.',
    '/images/cat-punch.jpg',
    5,
    true
  ),
  (
    'Stakes',
    'stakes',
    'UV-stabilized emitter stakes and lateral hold-down pegs to anchor drip lines and position water delivery accurately at crop roots.',
    '/images/cat-stakes.jpg',
    6,
    true
  ),
  (
    'Black Ghadi Pipe',
    'black-ghadi-pipe',
    'Pure black agricultural lay-flat Ghadi delivery pipe with configurable diameters, roll lengths, wall thickness, and pressure ratings.',
    '/images/cat-black-ghadi-pipe.jpg',
    7,
    true
  )
ON CONFLICT (slug) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. Starter Catalogue Products (All values editable via /admin/products)
-- ----------------------------------------------------------------------------
WITH cats AS (
  SELECT id, slug FROM public.categories
)
INSERT INTO public.products (
  category_id,
  name,
  slug,
  sku,
  short_description,
  description,
  brand,
  images,
  specifications,
  variants,
  available_units,
  minimum_order_quantity,
  colour,
  is_featured,
  is_active,
  sort_order,
  seo_title,
  seo_description
)
VALUES
  -- Connectors & Fittings: Tee Connector
  (
    (SELECT id FROM cats WHERE slug = 'connectors-fittings'),
    'Barbed Tee Connector',
    'barbed-tee-connector',
    'DE-CONN-TEE',
    'Three-way barbed tee fitting for branching drip lateral pipes cleanly across crop rows.',
    'Precision-molded polypropylene barbed tee connector designed for branching drip irrigation lateral lines. Dual-barb ribs maintain grip inside standard lateral tubing without extra clamps. Sizes and packaging units can be configured by the administrator.',
    'DishaEnterprises',
    '[{"url": "/images/cat-connectors-fittings.jpg", "alt": "Barbed Tee Connector and drip irrigation fittings"}]'::jsonb,
    '[
      {"label": "Fitting Type", "value": "3-Way Barbed Tee"},
      {"label": "Material", "value": "UV-Stabilized Polypropylene"},
      {"label": "Colour", "value": "Black"},
      {"label": "Application", "value": "Lateral Drip Pipe Branching"}
    ]'::jsonb,
    '[
      {"id": "tee-12mm", "label": "12 mm", "size": "12 mm", "sku": "DE-TEE-12", "is_active": true},
      {"id": "tee-16mm", "label": "16 mm", "size": "16 mm", "sku": "DE-TEE-16", "is_active": true},
      {"id": "tee-20mm", "label": "20 mm", "size": "20 mm", "sku": "DE-TEE-20", "is_active": true}
    ]'::jsonb,
    '["Pieces", "Packets", "Boxes"]'::jsonb,
    100,
    'Black',
    true,
    true,
    1,
    'Barbed Tee Connector | DishaEnterprises',
    'Agricultural barbed tee connectors for 12mm, 16mm, and 20mm drip irrigation lateral lines.'
  ),
  -- Connectors & Fittings: Elbow Connector
  (
    (SELECT id FROM cats WHERE slug = 'connectors-fittings'),
    'Barbed Elbow Connector (90°)',
    'barbed-elbow-connector',
    'DE-CONN-ELB',
    '90-degree barbed elbow fitting for neat row turns without kinking drip lateral pipes.',
    'Molded 90-degree barbed elbow connector allowing sharp directional changes in drip lateral lines while preventing pipe kinking and flow restriction.',
    'DishaEnterprises',
    '[{"url": "/images/cat-connectors-fittings.jpg", "alt": "90-degree barbed elbow irrigation connector"}]'::jsonb,
    '[
      {"label": "Angle", "value": "90 Degrees"},
      {"label": "Material", "value": "UV-Stabilized Polypropylene"},
      {"label": "Colour", "value": "Black"},
      {"label": "Connection", "value": "Dual Barbed Push-Fit"}
    ]'::jsonb,
    '[
      {"id": "elb-12mm", "label": "12 mm", "size": "12 mm", "sku": "DE-ELB-12", "is_active": true},
      {"id": "elb-16mm", "label": "16 mm", "size": "16 mm", "sku": "DE-ELB-16", "is_active": true},
      {"id": "elb-20mm", "label": "20 mm", "size": "20 mm", "sku": "DE-ELB-20", "is_active": true}
    ]'::jsonb,
    '["Pieces", "Packets", "Boxes"]'::jsonb,
    100,
    'Black',
    false,
    true,
    2,
    'Barbed Elbow Connector 90° | DishaEnterprises',
    '90-degree barbed elbow connectors for clean drip lateral pipe turns.'
  ),
  -- Connectors & Fittings: Straight Joiner
  (
    (SELECT id FROM cats WHERE slug = 'connectors-fittings'),
    'Barbed Straight Joiner',
    'barbed-straight-joiner',
    'DE-CONN-JNR',
    'Inline straight joiner for extending or repairing drip irrigation lateral pipes.',
    'Compact barbed straight joiner built to extend lateral drip lines or repair cut sections quickly in the field with a tight interference fit.',
    'DishaEnterprises',
    '[{"url": "/images/cat-connectors-fittings.jpg", "alt": "Barbed straight joiner connector"}]'::jsonb,
    '[
      {"label": "Fitting Type", "value": "Inline Straight Joiner"},
      {"label": "Material", "value": "UV-Stabilized Polypropylene"},
      {"label": "Colour", "value": "Black"}
    ]'::jsonb,
    '[
      {"id": "jnr-12mm", "label": "12 mm", "size": "12 mm", "sku": "DE-JNR-12", "is_active": true},
      {"id": "jnr-16mm", "label": "16 mm", "size": "16 mm", "sku": "DE-JNR-16", "is_active": true},
      {"id": "jnr-20mm", "label": "20 mm", "size": "20 mm", "sku": "DE-JNR-20", "is_active": true}
    ]'::jsonb,
    '["Pieces", "Packets", "Boxes"]'::jsonb,
    100,
    'Black',
    true,
    true,
    3,
    'Barbed Straight Joiner | DishaEnterprises',
    'Inline barbed straight joiners for 12mm, 16mm, and 20mm drip lateral pipes.'
  ),
  -- Connectors & Fittings: Reducer
  (
    (SELECT id FROM cats WHERE slug = 'connectors-fittings'),
    'Drip Line Reducer Connector',
    'drip-line-reducer-connector',
    'DE-CONN-RED',
    'Stepped barbed reducer connector for transitioning cleanly between different lateral pipe diameters.',
    'Stepped barbed reducer connector engineered to bridge larger feeder laterals down to smaller diameter drip lines cleanly.',
    'DishaEnterprises',
    '[{"url": "/images/cat-connectors-fittings.jpg", "alt": "Stepped barbed drip line reducer connector"}]'::jsonb,
    '[
      {"label": "Fitting Type", "value": "Stepped Barbed Reducer"},
      {"label": "Material", "value": "UV-Stabilized Polypropylene"},
      {"label": "Colour", "value": "Black"}
    ]'::jsonb,
    '[
      {"id": "red-16-12", "label": "16 mm x 12 mm", "size": "16 mm x 12 mm", "sku": "DE-RED-1612", "is_active": true},
      {"id": "red-20-16", "label": "20 mm x 16 mm", "size": "20 mm x 16 mm", "sku": "DE-RED-2016", "is_active": true}
    ]'::jsonb,
    '["Pieces", "Packets", "Boxes"]'::jsonb,
    100,
    'Black',
    false,
    true,
    4,
    'Drip Line Reducer Connector | DishaEnterprises',
    'Barbed reducer fittings for transitioning between 20mm, 16mm, and 12mm drip lines.'
  ),
  -- Connectors & Fittings: Coupler
  (
    (SELECT id FROM cats WHERE slug = 'connectors-fittings'),
    'Compression Coupler Fitting',
    'compression-coupler-fitting',
    'DE-CONN-CPL',
    'Heavy-duty lock coupler for secure lateral and sub-lateral line joints under operating pressure.',
    'Locking coupler fitting providing high pull-out resistance for agricultural drip irrigation networks where sustained line tension is required.',
    'DishaEnterprises',
    '[{"url": "/images/cat-connectors-fittings.jpg", "alt": "Compression coupler irrigation fitting"}]'::jsonb,
    '[
      {"label": "Fitting Type", "value": "Lock / Compression Coupler"},
      {"label": "Material", "value": "Virgin Polypropylene"},
      {"label": "Colour", "value": "Black"}
    ]'::jsonb,
    '[
      {"id": "cpl-16mm", "label": "16 mm", "size": "16 mm", "sku": "DE-CPL-16", "is_active": true},
      {"id": "cpl-20mm", "label": "20 mm", "size": "20 mm", "sku": "DE-CPL-20", "is_active": true}
    ]'::jsonb,
    '["Pieces", "Packets", "Boxes"]'::jsonb,
    100,
    'Black',
    false,
    true,
    5,
    'Compression Coupler Fitting | DishaEnterprises',
    'Secure locking coupler fittings for agricultural drip irrigation lines.'
  ),
  -- Grommet
  (
    (SELECT id FROM cats WHERE slug = 'grommet'),
    'Top-Hat Rubber Grommet Seal',
    'top-hat-rubber-grommet-seal',
    'DE-GRM-01',
    'Flexible black EPDM-grade rubber grommet for leak-tight take-off seating on PVC sub-main pipes.',
    'Precision-molded flexible rubber grommet seal designed to sit cleanly inside drilled sub-main holes and form a reliable watertight seal around take-off connectors.',
    'DishaEnterprises',
    '[
      {"url": "/images/cat-grommet.jpg", "alt": "Black top-hat rubber drip irrigation grommets"},
      {"url": "/images/grommet-takeoff-pair.jpg", "alt": "Rubber grommet paired with barbed take-off connector"}
    ]'::jsonb,
    '[
      {"label": "Profile", "value": "Top-Hat Seal Grommet"},
      {"label": "Material", "value": "Flexible Rubber Compound"},
      {"label": "Colour", "value": "Black"},
      {"label": "Application", "value": "PVC / HDPE Sub-main Take-Off Sealing"}
    ]'::jsonb,
    '[
      {"id": "grm-16mm", "label": "16 mm (Standard)", "size": "16 mm", "sku": "DE-GRM-16", "is_active": true},
      {"id": "grm-12mm", "label": "12 mm", "size": "12 mm", "sku": "DE-GRM-12", "is_active": true},
      {"id": "grm-20mm", "label": "20 mm", "size": "20 mm", "sku": "DE-GRM-20", "is_active": true}
    ]'::jsonb,
    '["Pieces", "Packets", "Boxes"]'::jsonb,
    200,
    'Black',
    true,
    true,
    1,
    'Top-Hat Rubber Grommet Seal | DishaEnterprises',
    'Flexible black rubber grommets for 12mm, 16mm, and 20mm drip irrigation take-offs.'
  ),
  -- Take-off
  (
    (SELECT id FROM cats WHERE slug = 'take-off'),
    'Barbed Take-off Start Connector',
    'barbed-take-off-start-connector',
    'DE-TKO-01',
    'Heavy-duty barbed take-off connector for connecting lateral drip lines to PVC or LDPE sub-mains.',
    'Durable start take-off connector engineered for tight engagement through rubber grommets into sub-main supply lines, providing smooth transition flow into drip laterals.',
    'DishaEnterprises',
    '[
      {"url": "/images/cat-takeoff.jpg", "alt": "Black barbed drip irrigation take-off start connectors"},
      {"url": "/images/grommet-takeoff-pair.jpg", "alt": "Take-off connector with rubber grommet seal"}
    ]'::jsonb,
    '[
      {"label": "Type", "value": "Grommet-Fit Barbed Take-off"},
      {"label": "Material", "value": "UV-Stabilized Polypropylene"},
      {"label": "Colour", "value": "Black"}
    ]'::jsonb,
    '[
      {"id": "tko-12mm", "label": "12 mm", "size": "12 mm", "sku": "DE-TKO-12", "is_active": true},
      {"id": "tko-16mm", "label": "16 mm", "size": "16 mm", "sku": "DE-TKO-16", "is_active": true},
      {"id": "tko-20mm", "label": "20 mm", "size": "20 mm", "sku": "DE-TKO-20", "is_active": true}
    ]'::jsonb,
    '["Pieces", "Packets", "Boxes"]'::jsonb,
    100,
    'Black',
    true,
    true,
    1,
    'Barbed Take-off Start Connector | DishaEnterprises',
    'Barbed drip irrigation take-off start connectors for 12mm, 16mm, and 20mm laterals.'
  ),
  -- End Cap
  (
    (SELECT id FROM cats WHERE slug = 'end-cap'),
    'Figure-8 & Barbed End Cap Set',
    'figure-8-barbed-end-cap',
    'DE-END-01',
    'Lateral line termination end stops available in figure-8 fold style and push-fit barbed end caps.',
    'Designed for secure sealing at the end of drip lateral lines while allowing fast unclipping for periodic line flushing in field maintenance.',
    'DishaEnterprises',
    '[{"url": "/images/cat-end-cap.jpg", "alt": "Black figure-8 drip end stops and barbed end caps"}]'::jsonb,
    '[
      {"label": "Closure Style", "value": "Figure-8 / Barbed End Cap"},
      {"label": "Material", "value": "UV-Stabilized Polypropylene"},
      {"label": "Colour", "value": "Black"}
    ]'::jsonb,
    '[
      {"id": "end-fig8-16", "label": "Figure-8 (16 mm)", "size": "16 mm Figure-8", "sku": "DE-END-F8-16", "is_active": true},
      {"id": "end-cap-16", "label": "Barbed Cap (16 mm)", "size": "16 mm Barbed", "sku": "DE-END-BC-16", "is_active": true},
      {"id": "end-fig8-12", "label": "Figure-8 (12 mm)", "size": "12 mm Figure-8", "sku": "DE-END-F8-12", "is_active": true}
    ]'::jsonb,
    '["Pieces", "Packets", "Boxes"]'::jsonb,
    100,
    'Black',
    false,
    true,
    1,
    'Figure-8 & Barbed Drip End Cap | DishaEnterprises',
    'Drip irrigation lateral end caps and figure-8 flushable end stops.'
  ),
  -- Punch
  (
    (SELECT id FROM cats WHERE slug = 'punch'),
    'Ergonomic Lateral Hole Punch Tool',
    'ergonomic-lateral-hole-punch-tool',
    'DE-PNC-01',
    'Precision hardened-tip hand punch for clean dripper and take-off holes without tearing pipe walls.',
    'Ergonomic field punch tool featuring a precision cutting tip and comfortable contoured handle for clean, consistent perforation of drip lateral and sub-main pipes.',
    'DishaEnterprises',
    '[
      {"url": "/images/cat-punch.jpg", "alt": "Ergonomic drip irrigation hole punch tool"},
      {"url": "/images/punch-in-action.jpg", "alt": "Drip irrigation punch tool aligned on black pipe"}
    ]'::jsonb,
    '[
      {"label": "Tip Material", "value": "Hardened Steel Cutting Tip"},
      {"label": "Body Material", "value": "Reinforced Polymer Grip"},
      {"label": "Function", "value": "Dripper & Take-off Perforation"}
    ]'::jsonb,
    '[
      {"id": "pnc-3mm", "label": "3 mm Dripper Punch", "size": "3 mm", "sku": "DE-PNC-3", "is_active": true},
      {"id": "pnc-8mm", "label": "8 mm / Sub-main Punch", "size": "8 mm", "sku": "DE-PNC-8", "is_active": true},
      {"id": "pnc-16mm", "label": "16 mm Grommet Drill/Punch", "size": "16 mm", "sku": "DE-PNC-16", "is_active": true}
    ]'::jsonb,
    '["Pieces", "Boxes"]'::jsonb,
    10,
    'Forest Green / Black',
    false,
    true,
    1,
    'Ergonomic Lateral Hole Punch Tool | DishaEnterprises',
    'Precision hole punch tools for agricultural drip irrigation pipe installations.'
  ),
  -- Stakes
  (
    (SELECT id FROM cats WHERE slug = 'stakes'),
    'UV-Stabilized Drip Emitter Stake & Peg',
    'uv-stabilized-drip-emitter-stake',
    'DE-STK-01',
    'Rigid anchor stakes and hold-down pegs to position emitters and secure drip lateral tubing.',
    'Heavy-duty barbed drip emitter stakes and serrated lateral hold-down pegs designed to keep drip lines and micro-emitters securely anchored at the plant root zone.',
    'DishaEnterprises',
    '[{"url": "/images/cat-stakes.jpg", "alt": "Black UV-stabilized drip emitter stakes and lateral pegs"}]'::jsonb,
    '[
      {"label": "Material", "value": "UV-Stabilized Polypropylene"},
      {"label": "Colour", "value": "Black"},
      {"label": "Application", "value": "Emitter Positioning & Pipe Anchoring"}
    ]'::jsonb,
    '[
      {"id": "stk-peg-16", "label": "Lateral Hold-Down Peg (16 mm)", "size": "16 mm Peg", "sku": "DE-STK-P16", "is_active": true},
      {"id": "stk-emitter", "label": "Micro-Tube Emitter Stake", "size": "Standard Stake", "sku": "DE-STK-EM", "is_active": true}
    ]'::jsonb,
    '["Pieces", "Packets", "Boxes"]'::jsonb,
    100,
    'Black',
    false,
    true,
    1,
    'UV-Stabilized Drip Emitter Stake & Peg | DishaEnterprises',
    'UV-stabilized drip emitter stakes and hold-down lateral pegs for agricultural rows.'
  ),
  -- Black Ghadi Pipe (Strictly Black Only!)
  (
    (SELECT id FROM cats WHERE slug = 'black-ghadi-pipe'),
    'Black Ghadi Pipe (Lay-Flat Agricultural Pipe)',
    'black-ghadi-pipe-lay-flat',
    'DE-GHADI-BLK',
    'Heavy-duty strictly BLACK lay-flat agricultural Ghadi pipe with configurable diameter, roll length, thickness, and pressure rating.',
    'Pure black agricultural lay-flat Ghadi delivery pipe built for reliable farm water conveyance, pump-to-submain transfer, and portable irrigation layouts. Supplied exclusively in Black unless additional colour variants are configured by the administrator. Diameter, roll length, wall thickness, material grade, and pressure rating are configurable per enquiry.',
    'DishaEnterprises',
    '[
      {"url": "/images/cat-black-ghadi-pipe.jpg", "alt": "Black Ghadi Pipe coiled lay-flat agricultural delivery pipe"},
      {"url": "/images/black-ghadi-pipe-detail.jpg", "alt": "Black Ghadi Pipe unrolled flat wall thickness detail"}
    ]'::jsonb,
    '[
      {"label": "Colour", "value": "Black Only"},
      {"label": "Pipe Format", "value": "Agricultural Lay-Flat Pipe (Ghadi Pipe)"},
      {"label": "Diameter Options", "value": "Configurable (e.g. 2 inch / 2.5 inch / 3 inch / 4 inch)"},
      {"label": "Roll Length", "value": "Configurable per requirement"},
      {"label": "Wall Thickness", "value": "Configurable (Gauge / Micron / mm)"},
      {"label": "Material Grade", "value": "Heavy-Duty Black Polymer (Configurable in Admin)"},
      {"label": "Pressure Rating", "value": "Configurable per wall thickness & diameter"}
    ]'::jsonb,
    '[
      {
        "id": "ghadi-2in-black",
        "label": "2 Inch (63 mm) — Black",
        "size": "2 Inch / 63 mm",
        "sku": "DE-GHADI-63-BLK",
        "diameter": "63 mm (2 inch)",
        "roll_length": "Configurable (e.g. 100 m / Roll)",
        "thickness": "Configurable",
        "material": "Black Agricultural Lay-Flat Polymer",
        "pressure_rating": "Configurable",
        "unit": "Rolls",
        "is_active": true
      },
      {
        "id": "ghadi-25in-black",
        "label": "2.5 Inch (75 mm) — Black",
        "size": "2.5 Inch / 75 mm",
        "sku": "DE-GHADI-75-BLK",
        "diameter": "75 mm (2.5 inch)",
        "roll_length": "Configurable (e.g. 100 m / Roll)",
        "thickness": "Configurable",
        "material": "Black Agricultural Lay-Flat Polymer",
        "pressure_rating": "Configurable",
        "unit": "Rolls",
        "is_active": true
      },
      {
        "id": "ghadi-3in-black",
        "label": "3 Inch (90 mm) — Black",
        "size": "3 Inch / 90 mm",
        "sku": "DE-GHADI-90-BLK",
        "diameter": "90 mm (3 inch)",
        "roll_length": "Configurable (e.g. 100 m / Roll)",
        "thickness": "Configurable",
        "material": "Black Agricultural Lay-Flat Polymer",
        "pressure_rating": "Configurable",
        "unit": "Rolls",
        "is_active": true
      },
      {
        "id": "ghadi-4in-black",
        "label": "4 Inch (110 mm) — Black",
        "size": "4 Inch / 110 mm",
        "sku": "DE-GHADI-110-BLK",
        "diameter": "110 mm (4 inch)",
        "roll_length": "Configurable (e.g. 50 m / 100 m Roll)",
        "thickness": "Configurable",
        "material": "Black Agricultural Lay-Flat Polymer",
        "pressure_rating": "Configurable",
        "unit": "Rolls",
        "is_active": true
      }
    ]'::jsonb,
    '["Rolls", "Meters", "Bundles"]'::jsonb,
    5,
    'Black',
    true,
    true,
    1,
    'Black Ghadi Pipe (Lay-Flat Agricultural Pipe) | DishaEnterprises',
    'Black lay-flat agricultural Ghadi pipe with configurable diameter, roll length, thickness, and pressure ratings.'
  )
ON CONFLICT (slug) DO NOTHING;
