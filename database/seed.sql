-- ============================================================================
-- ERETO NAMUNYAK CBO - SEED DATA
-- ============================================================================

-- 1. ROLES
INSERT INTO roles (role_key, name, description, permissions) VALUES
('super_admin', 'Super Administrator', 'Full platform access, admin user management, system settings and financial audits', '["all"]'::jsonb),
('content_admin', 'Content Administrator', 'Manage projects, news, events, team members, mission and gallery', '["projects", "news", "events", "team", "gallery", "mission"]'::jsonb),
('finance_admin', 'Finance Administrator', 'Manage donations, transactions, Paystack audits and financial reports', '["donations", "transactions", "reports"]'::jsonb),
('editor', 'Editor', 'Draft and edit articles, project updates and review incoming messages', '["news_edit", "projects_edit", "messages"]'::jsonb)
ON CONFLICT (role_key) DO NOTHING;

-- 2. PROJECT CATEGORIES
INSERT INTO project_categories (name, slug, description) VALUES
('Environmental Conservation', 'environmental-conservation', 'Tree planting, climate resilience, water catchment restoration and eco-stewardship.'),
('Education & Scholarships', 'education-scholarships', 'Sponsoring vulnerable children, providing scholastic materials and school infrastructure.'),
('Women Empowerment', 'women-empowerment', 'Micro-enterprise training, indigenous beadwork cooperatives and maternal wellness.'),
('Youth Empowerment', 'youth-empowerment', 'Digital literacy, vocational skills, sports mentorship and entrepreneurship.'),
('Special Needs (PWSN)', 'special-needs-pwsn', 'Mobility assistive devices, rehabilitation support, and dignity kits for persons with disabilities.'),
('Faith & Community', 'faith-community', 'Community harmony, peacebuilding, inter-generational dialogue and civic engagement.')
ON CONFLICT (slug) DO NOTHING;

-- 3. PROJECTS
INSERT INTO projects (title, slug, short_description, full_description, category_id, location, target_amount, raised_amount, cover_image, status, featured, start_date, end_date) VALUES
(
    'Olturoto Indigenous Reforestation & Greening Initiative',
    'olturoto-indigenous-reforestation',
    'Restoring 100+ hectares of degraded indigenous forest canopy with native tree species and school woodlots.',
    'The Olturoto Indigenous Reforestation & Greening Initiative is our flagship climate action response. Ereto Namunyak CBO mobilizes pastoralist communities, schools, and youth volunteers to establish community tree nurseries, plant drought-tolerant indigenous species, and protect vital water springs. Over 35,000 trees have been planted across schools, churches, and communal grazing lands, curbing desertification and fostering environmental stewardship for future generations.',
    1,
    'Kajiado & Narok Region, Kenya',
    1500000.00,
    980000.00,
    '/images/environment-conservation.jpeg',
    'published',
    TRUE,
    '2025-01-15',
    '2026-12-31'
),
(
    'Ereto Neema Education Support & Scholarship Fund',
    'ereto-neema-education-support',
    'Providing full secondary school bursaries, uniforms, textbooks, and mentoring for 120 pastoralist students.',
    'Education is the greatest equalizer. In many rural pastoralist communities, bright children from vulnerable families risk dropping out of school due to lack of fees and scholastic supplies. The Ereto Neema Education Support Fund pairs identified vulnerable orphans and children with sponsors, fully covering tuition fees, boarding necessities, and holistic life-skills mentorship camps during holidays.',
    2,
    'Kajiado Central, Kenya',
    2000000.00,
    1450000.00,
    '/images/education-1.jpeg',
    'published',
    TRUE,
    '2025-02-01',
    '2026-11-30'
),
(
    'Enkare Maasai Women Artisan & Micro-Finance Cooperative',
    'enkare-maasai-women-artisan-cooperative',
    'Empowering 85 indigenous women through beadwork value addition, fair trade markets, and village savings pools.',
    'The Enkare Maasai Women Cooperative brings together rural women artisans to refine their traditional beaded jewelry and crafts for both national and international ethical markets. Ereto Namunyak provides modern design training, direct fair-trade market access, and a rotating micro-credit table-banking fund, enabling women to pay school fees, access healthcare, and become financially independent leaders in their homes.',
    3,
    'Ilbisil & Namanga Corridor, Kenya',
    1200000.00,
    780000.00,
    '/images/women-empowerment.jpeg',
    'published',
    TRUE,
    '2025-03-10',
    '2026-10-31'
),
(
    'PWSN Dignity, Care & Assistive Devices Outreach',
    'pwsn-dignity-care-assistive-devices',
    'Distributing wheelchairs, crutches, hearing aids, and nutrition packs to Persons with Special Needs in remote settlements.',
    'Persons With Special Needs (PWSN) in rural and remote pastoralist areas frequently face severe mobility barriers, social stigma, and lack of specialized care. Led by dedicated community champions, Ereto Namunyak maps individuals with disabilities, delivers fitted wheelchairs and mobility crutches, links them to medical therapy, and advocates fiercely for their inclusion in community life and government disability grants.',
    5,
    'Kajiado South & East, Kenya',
    1800000.00,
    1120000.00,
    '/images/pwsn-support.jpeg',
    'published',
    TRUE,
    '2025-04-01',
    '2026-12-31'
),
(
    'Maa Youth Digital Hub & Vocational Empowerment',
    'maa-youth-digital-hub-vocational-empowerment',
    'Training young pastoralists in ICT, digital entrepreneurship, electrical wiring, and solar installation.',
    'The Maa Youth Digital Hub bridges the technological divide by equipping young men and women with in-demand practical skills. From computer literacy, graphic design, and software fundamentals to solar photovoltaic installation and motorcycle mechanics, this program steers youth toward self-employment and sustainable livelihood alternatives.',
    4,
    'Isinya & Kajiado Town, Kenya',
    1600000.00,
    890000.00,
    '/images/youth-empowerment.jpeg',
    'published',
    FALSE,
    '2025-05-15',
    '2026-12-15'
),
(
    'Community Peace, Faith & Inter-Generational Harmony Forum',
    'community-peace-faith-harmony-forum',
    'Fostering inter-community reconciliation, elder mentorship, youth peace ambassadors, and faith-based community service.',
    'Building upon our deep heritage of mutual assistance ("Ereto Namunyak"), this program unites church elders, women leaders, traditional clan custodians, and youth to address resource conflicts, early marriages, and social cohesion. Through regular community dialogues, sports tournaments, and fellowship, we nurture resilient and peaceful communities.',
    6,
    'Kajiado, Narok & Samburu Outreach, Kenya',
    800000.00,
    540000.00,
    '/images/church-1.jpeg',
    'published',
    FALSE,
    '2025-06-01',
    '2026-12-31'
)
ON CONFLICT (slug) DO NOTHING;

-- 4. TEAM MEMBERS
INSERT INTO team_members (name, role, department, bio, photo_url, email, phone, display_order, is_active)
SELECT name, role, department, bio, photo_url, email, phone, display_order, is_active
FROM (VALUES
(
    'Peter Shuel',
    'Founder & Executive Patron',
    'Executive Leadership',
    'Visionary community leader and founder of Ereto Namunyak CBO. Peter has dedicated over 15 years to grassroots mobilization, youth mentorship, and sustainable community empowerment across Kenya.',
    '/images/peter-shuel-founder.jpeg',
    'peter.shuel@eretonamunyak.org',
    '+254 722 000 001',
    1,
    TRUE
),
(
    'Felix Siatoi',
    'Executive Coordinator',
    'Operations & Programs',
    'Dynamic development coordinator overseeing programmatic execution, donor relationships, community field chapters, and strategic partnerships.',
    '/images/felix-siatoi-coordinator.jpeg',
    'felix.siatoi@eretonamunyak.org',
    '+254 722 000 002',
    2,
    TRUE
),
(
    'Isaiah Nkeeni',
    'Secretary General',
    'Administration & Governance',
    'Experienced administrator ensuring institutional compliance, official records, legal governance, and inter-agency coordination for the organization.',
    '/images/isaiah-nkeeni-secretary.jpeg',
    'isaiah.nkeeni@eretonamunyak.org',
    '+254 722 000 003',
    3,
    TRUE
),
(
    'Maria Linti',
    'Treasurer & Finance Lead',
    'Finance & Audits',
    'Prudent financial steward overseeing transparent budget allocation, donor reporting, micro-grant management, and financial audit compliance.',
    '/images/maria-linti-treasurer.jpeg',
    'maria.linti@eretonamunyak.org',
    '+254 722 000 004',
    4,
    TRUE
),
(
    'Amos Letela',
    'ICT & Digital Strategy Director',
    'Technology & Media',
    'Technologist driving digital literacy programs, web management, communications, and data-driven impact monitoring for grassroots initiatives.',
    '/images/amos-letela-ict.jpeg',
    'amos.letela@eretonamunyak.org',
    '+254 722 000 005',
    5,
    TRUE
),
(
    'Esther Mpoyio',
    'Head of Women Affairs & Welfare',
    'Women & Family Welfare',
    'Passionate grassroots advocate spearheading women beadwork cooperatives, maternal health sensitization, and girl-child educational retention.',
    '/images/esther-mpoyio-women-affairs.jpeg',
    'esther.mpoyio@eretonamunyak.org',
    '+254 722 000 006',
    6,
    TRUE
),
(
    'Kariankei Kipain',
    'Head of Environmental & Conservation Affairs',
    'Climate & Agriculture',
    'Environmental specialist coordinating indigenous tree nurseries, pasture management, water pan desiltation, and community climate adaptation.',
    '/images/kariankei-kipain-environmental-affairs.jpeg',
    'kariankei.kipain@eretonamunyak.org',
    '+254 722 000 007',
    7,
    TRUE
),
(
    'Joel Morijoi',
    'Lead, PWSN Support & Church Affairs',
    'Special Needs & Faith Outreach',
    'Community champion advocating for Persons With Special Needs (PWSN), assistive mobility distribution, and church community outreach.',
    '/images/joel-morijoi-pwsn-church-affairs.jpeg',
    'joel.morijoi@eretonamunyak.org',
    '+254 722 000 008',
    8,
    TRUE
)
) AS seeded_team(name, role, department, bio, photo_url, email, phone, display_order, is_active)
WHERE NOT EXISTS (
    SELECT 1 FROM team_members existing
    WHERE LOWER(existing.name) = LOWER(seeded_team.name)
);

-- 5. MISSION AREAS & PILLARS
WITH ranked_mission_areas AS (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY LOWER(title) ORDER BY id ASC) AS rn
    FROM mission_areas
)
DELETE FROM mission_areas
WHERE id IN (SELECT id FROM ranked_mission_areas WHERE rn > 1);

CREATE UNIQUE INDEX IF NOT EXISTS idx_mission_areas_title_unique
    ON mission_areas (LOWER(title));

WITH seeded_mission_areas(title, description, icon, image_url, display_order, is_active) AS (
    VALUES
(
    'Education & Scholastic Growth',
    'Unlocking the potential of vulnerable children through bursaries, school supplies, learning infrastructure, and academic mentorship.',
    'fa-graduation-cap',
    '/images/education-2.jpeg',
    1,
    TRUE
),
(
    'Environmental Stewardship & Climate Action',
    'Restoring semi-arid biodiversity, planting indigenous trees, harvesting rain water, and championing renewable clean energy.',
    'fa-seedling',
    '/images/environment-4.jpeg',
    2,
    TRUE
),
(
    'Women Economic Self-Reliance',
    'Equipping pastoralist women with financial literacy, value-added traditional craft exports, and cooperative micro-credit.',
    'fa-female',
    '/images/women-empowerment.jpeg',
    3,
    TRUE
),
(
    'PWSN Dignity & Inclusion',
    'Ensuring individuals with physical and developmental disabilities receive assistive mobility devices, therapy, and social inclusion.',
    'fa-wheelchair',
    '/images/pwsn-support.jpeg',
    4,
    TRUE
),
(
    'Youth Empowerment & Digital Skills',
    'Guiding the next generation through digital technology training, sports mentorship, vocational apprenticeships, and entrepreneurship.',
    'fa-laptop-code',
    '/images/youth-empowerment.jpeg',
    5,
    TRUE
),
(
    'Faith, Peace & Cultural Heritage',
    'Fostering peaceful coexistence, honoring noble cultural traditions, and mobilizing faith-based communities for collective service.',
    'fa-church',
    '/images/church-2.jpeg',
    6,
    TRUE
)
)
INSERT INTO mission_areas (title, description, icon, image_url, display_order, is_active)
SELECT seeded.title, seeded.description, seeded.icon, seeded.image_url, seeded.display_order, seeded.is_active
FROM seeded_mission_areas AS seeded
WHERE NOT EXISTS (
    SELECT 1 FROM mission_areas existing
    WHERE LOWER(existing.title) = LOWER(seeded.title)
);

-- 6. GALLERY
WITH ranked_gallery AS (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY LOWER(title), MD5(image_url) ORDER BY id ASC) AS rn
    FROM gallery
)
DELETE FROM gallery WHERE id IN (SELECT id FROM ranked_gallery WHERE rn > 1);

CREATE UNIQUE INDEX IF NOT EXISTS idx_gallery_identity_unique
    ON gallery (LOWER(title), MD5(image_url));

WITH seeded_gallery(title, category, image_url, description, is_featured) AS (
    VALUES
('Tree Planting Drive at Olturoto', 'Environment', '/images/environment-conservation.jpeg', 'Volunteers planting indigenous acacia and cedar seedlings during the rains.', TRUE),
('School Desk & Stationery Handover', 'Education', '/images/education-1.jpeg', 'Delivering desks and textbooks to eager primary school learners.', TRUE),
('Pastoralist Women Artisan Collective', 'Empowerment', '/images/women-empowerment.jpeg', 'Traditional beadwork workshop showcasing intricate Maasai necklaces.', TRUE),
('Wheelchair Distribution Day', 'Special Needs', '/images/pwsn-support.jpeg', 'Providing new mobility wheelchairs to beneficiaries in rural outposts.', TRUE),
('Youth Tech Training Workshop', 'Youth', '/images/youth-empowerment.jpeg', 'Youth engaged in computer literacy and digital marketing training.', TRUE),
('Community Fellowship & Thanksgiving', 'Church', '/images/church-1.jpeg', 'Elders and community members gathering for peace prayer and fellowship.', TRUE),
('Classroom Learning Sessions', 'Education', '/images/education-3.jpeg', 'Young students participating attentively in their newly renovated classroom.', TRUE),
('Community Conservation Briefing', 'Environment', '/images/environment-3.jpeg', 'Field officers demonstrating sustainable soil and moisture conservation techniques.', TRUE),
('Inter-Generational Dialogue', 'Church', '/images/church-3.jpeg', 'Youth and community elders discussing community peace and stewardship.', TRUE)
)
INSERT INTO gallery (title, category, image_url, description, is_featured)
SELECT seeded.title, seeded.category, seeded.image_url, seeded.description, seeded.is_featured
FROM seeded_gallery AS seeded
WHERE NOT EXISTS (
    SELECT 1 FROM gallery existing
    WHERE LOWER(existing.title) = LOWER(seeded.title)
      AND MD5(existing.image_url) = MD5(seeded.image_url)
);

-- 7. NEWS & ARTICLES
INSERT INTO news (title, slug, summary, content, cover_image, author, is_published, published_at) VALUES
(
    'Over 10,000 Indigenous Seedlings Planted in Kajiado Reforestation Drive',
    'over-10000-indigenous-seedlings-planted',
    'Ereto Namunyak CBO rallied over 300 volunteers and school children in a transformative environmental conservation exercise.',
    'In our ongoing quest to combat desertification and restore indigenous tree cover, Ereto Namunyak CBO, in collaboration with local schools and environmental agencies, successfully planted 10,250 native tree seedlings across selected hilltops and water catchment areas. The event was led by Kariankei Kipain, Head of Environmental Affairs, who emphasized the importance of post-planting care and community guardianship.',
    '/images/environment-conservation.jpeg',
    'Ereto Editorial Team',
    TRUE,
    '2026-02-18 10:00:00+03'
),
(
    'Ereto Neema Scholarship Fund Expands to 60 New Secondary Students',
    'scholarship-fund-expands-to-60-new-students',
    'Thanks to our generous donors and partners, 60 additional bright students from pastoralist families have received full bursaries.',
    'Securing an uninterrupted high school education remains a huge milestone for many vulnerable youth in the Maasai region. Executive Patron Peter Shuel and Coordinator Felix Siatoi presided over the awarding of scholarship letters and boarding necessities kits to 60 beneficiaries. We extend heartfelt gratitude to all individual donors and online contributors who made this milestone possible.',
    '/images/education-2.jpeg',
    'Amos Letela',
    TRUE,
    '2026-03-04 14:30:00+03'
),
(
    'Empowering Lives: 40 Wheelchairs & Assistive Kits Distributed to PWSN',
    'empowering-lives-40-wheelchairs-distributed',
    'A landmark medical and mobility outreach brings freedom of movement and dignity to people living with disabilities.',
    'Under the stewardship of Joel Morijoi, our PWSN support division conducted an intensive mapping exercise that culminated in the direct handover of 40 custom-fitted rough-terrain wheelchairs, walking crutches, and dietary nutritional packs. Beneficiary families expressed profound relief and joy as their loved ones regained mobility and inclusion.',
    '/images/pwsn-support.jpeg',
    'Esther Mpoyio',
    TRUE,
    '2026-03-12 11:15:00+03'
)
ON CONFLICT (slug) DO NOTHING;

-- 8. EVENTS
WITH ranked_events AS (
    SELECT id, ROW_NUMBER() OVER (
        PARTITION BY LOWER(title), event_date, LOWER(location)
        ORDER BY id ASC
    ) AS rn
    FROM events
)
DELETE FROM events WHERE id IN (SELECT id FROM ranked_events WHERE rn > 1);

CREATE UNIQUE INDEX IF NOT EXISTS idx_events_identity_unique
    ON events (LOWER(title), event_date, LOWER(location));

WITH seeded_events(title, description, event_date, event_time, location, cover_image, is_upcoming, registration_link) AS (
    VALUES
(
    'Annual Ereto Namunyak Green Marathon & Tree Planting Expo',
    'Join hundreds of community athletes, conservationists, and families for a 10km run followed by mass tree planting at Olturoto grounds.',
    DATE '2026-12-05',
    '07:00 AM - 01:00 PM EAT',
    'Olturoto Community Grounds, Kajiado County',
    '/images/environment-initiative.jpeg',
    TRUE,
    '/join.html?type=volunteer'
),
(
    'Pastoralist Youth Digital Skills & Innovation Summit',
    'A two-day immersive summit covering practical digital freelancing, renewable solar tech, and small business financial management.',
    DATE '2026-12-18',
    '09:00 AM - 04:00 PM EAT',
    'Ereto Community Center, Isinya',
    '/images/youth-empowerment.jpeg',
    TRUE,
    '/join.html?type=member'
),
(
    'PWSN Community Medical & Assistive Device Outreach',
    'Free medical assessment, orthopedic screening, and distribution of mobility aids for persons with physical challenges.',
    DATE '2027-01-16',
    '08:30 AM - 04:30 PM EAT',
    'Kajiado Central Health Compound',
    '/images/pwsn-support.jpeg',
    TRUE,
    '/contact.html'
)
)
INSERT INTO events (title, description, event_date, event_time, location, cover_image, is_upcoming, registration_link)
SELECT seeded.title, seeded.description, seeded.event_date, seeded.event_time, seeded.location,
       seeded.cover_image, seeded.is_upcoming, seeded.registration_link
FROM seeded_events AS seeded
WHERE NOT EXISTS (
    SELECT 1 FROM events existing
    WHERE LOWER(existing.title) = LOWER(seeded.title)
      AND existing.event_date = seeded.event_date
      AND LOWER(existing.location) = LOWER(seeded.location)
);

-- 9. TESTIMONIALS
WITH ranked_testimonials AS (
    SELECT id, ROW_NUMBER() OVER (
        PARTITION BY LOWER(author_name), MD5(quote)
        ORDER BY id ASC
    ) AS rn
    FROM testimonials
)
DELETE FROM testimonials WHERE id IN (SELECT id FROM ranked_testimonials WHERE rn > 1);

CREATE UNIQUE INDEX IF NOT EXISTS idx_testimonials_identity_unique
    ON testimonials (LOWER(author_name), MD5(quote));

WITH seeded_testimonials(author_name, role_or_title, quote, photo_url, rating, is_active) AS (
    VALUES
(
    'Siparo Ole Sankale',
    'Community Elder & Parent',
    'Before Ereto Namunyak stepped in, two of my daughters faced dropping out of school. Today, one is in Form 3 and the other in college. Ereto has brought a bright dawn to our clan.',
    '/images/church-3.jpeg',
    5,
    TRUE
),
(
    'Naisula Mary',
    'Chairperson, Women Beadwork Hub',
    'Through the table banking and beadwork training, I bought my own dairy goat and paid my son examination fees. We have discovered our dignity as Maasai women.',
    '/images/women-empowerment.jpeg',
    5,
    TRUE
),
(
    'Jackson Kilonzo',
    'PWSN Beneficiary',
    'The all-terrain wheelchair I received from Ereto Namunyak transformed my life. I can now commute to the market and run my small electronics repair shop with independence.',
    '/images/pwsn-support.jpeg',
    5,
    TRUE
)
)
INSERT INTO testimonials (author_name, role_or_title, quote, photo_url, rating, is_active)
SELECT seeded.author_name, seeded.role_or_title, seeded.quote, seeded.photo_url, seeded.rating, seeded.is_active
FROM seeded_testimonials AS seeded
WHERE NOT EXISTS (
    SELECT 1 FROM testimonials existing
    WHERE LOWER(existing.author_name) = LOWER(seeded.author_name)
      AND MD5(existing.quote) = MD5(seeded.quote)
);

-- 10. WEBSITE SETTINGS
INSERT INTO website_settings (setting_key, setting_value, category, description) VALUES
('site_name', 'Ereto Namunyak CBO', 'general', 'Organization official legal name'),
('site_tagline', 'Empowering Communities, Restoring Hope, Building Resilient Futures', 'general', 'Motto & slogan'),
('contact_email', 'eretonamunyak@gmail.com', 'contact', 'Public inquiry email address'),
('contact_phone', '0719584657', 'contact', 'Official helpline and WhatsApp phone'),
('contact_address', 'P.O. Box 128 - 01100, Kajiado Central, Kenya', 'contact', 'Physical office address'),
('reg_number', 'CBO/KJD/2022/0488', 'general', 'Government CBO registration certificate number'),
('hero_title', 'Empowering Maasai Communities with Dignity & Sustainable Hope', 'homepage', 'Main hero heading text'),
('hero_subtitle', 'Rooted in mutual support (Ereto Namunyak), we champion quality education, climate restoration, women cooperatives, youth skills, and dignity for persons with disabilities.', 'homepage', 'Hero sub-headline text'),
('stats_trees', '35,000+', 'stats', 'Trees planted to date'),
('stats_students', '480+', 'stats', 'Students supported with bursaries'),
('stats_women', '350+', 'stats', 'Women empowered in micro-finance'),
('stats_pwsn', '180+', 'stats', 'Persons with special needs assisted'),
('paystack_currency', 'KES', 'payments', 'Paystack transaction currency')
ON CONFLICT (setting_key) DO NOTHING;
