-- Auto-generated from Wikidata CC0 Public Domain Historical Lineages (strictly deceased figures)
BEGIN;
SET LOCAL app.bypass_rls = 'on';
INSERT INTO users (id, email, display_name, preferred_locale, is_adult_verified, adult_verification_method, birth_year)
VALUES ('10000000-0000-4000-8000-000000000001', 'curator@proudlineage.example', 'Public Historical Curator', 'en-IN', TRUE, 'SELF_ATTESTED_18_PLUS', 1990)
ON CONFLICT (id) DO NOTHING;
INSERT INTO vaults (id, name, graph_version, terminology_pack, subscription_tier, billing_market, encrypted_dek, created_by)
VALUES ('20000000-0000-4000-8000-000000000101', 'Tagore Historical Lineage (Wikidata CC0)', 1, 'hi-IN-north', 'HOUSEHOLD_VAULT', 'IN', 'public-historical-vault-dek', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO vault_members (vault_id, user_id, role, branch_scope, two_fa_enabled)
VALUES ('20000000-0000-4000-8000-000000000101', '10000000-0000-4000-8000-000000000001', 'STEWARD', 'ALL', TRUE)
ON CONFLICT (vault_id, user_id) DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('bcc736fc-fddb-49f0-85be-5569a0fa8fa0', '20000000-0000-4000-8000-000000000101', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1888-11-27', '1961-06-03', 'Jorasanko Thakur Bari', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', 'bcc736fc-fddb-49f0-85be-5569a0fa8fa0', 'BIRTH', 'en', 'Rathindranath Tagore', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', 'bcc736fc-fddb-49f0-85be-5569a0fa8fa0', 'BIRTH', 'hi-Deva', 'रथीन्द्रनाथ ठाकुर', FALSE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('c5751a91-92d8-48df-8f3b-5ff803202927', '20000000-0000-4000-8000-000000000101', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1861-05-07', '1941-08-07', 'Kolkata', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', 'c5751a91-92d8-48df-8f3b-5ff803202927', 'BIRTH', 'en', 'Rabindranath Tagore', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', 'c5751a91-92d8-48df-8f3b-5ff803202927', 'BIRTH', 'hi-Deva', 'रवीन्द्रनाथ ठाकुर', FALSE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('b841b592-7e82-4acc-8200-30b0c196c76b', '20000000-0000-4000-8000-000000000101', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1817-05-15', '1905-01-19', 'Kolkata', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', 'b841b592-7e82-4acc-8200-30b0c196c76b', 'BIRTH', 'en', 'Debendranath Tagore', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', 'b841b592-7e82-4acc-8200-30b0c196c76b', 'BIRTH', 'hi-Deva', 'देवेन्द्रनाथ ठाकुर', FALSE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('7429ac37-0d95-4a1f-848c-88d834c5d2f5', '20000000-0000-4000-8000-000000000101', 'F', 'DECEASED', 'PUBLIC_DECEASED', '1873-01-01', '1902-11-23', 'Phultala Upazila', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', '7429ac37-0d95-4a1f-848c-88d834c5d2f5', 'BIRTH', 'en', 'Mrinalini Devi', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('edb926a9-b2a5-47d2-82ff-eaf6747a6452', '20000000-0000-4000-8000-000000000101', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1829-01-01', '1858-01-01', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', 'edb926a9-b2a5-47d2-82ff-eaf6747a6452', 'BIRTH', 'en', 'Nagendranath Tagore', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('b786bcbf-381a-4d7f-8ed9-826b9a84cff8', '20000000-0000-4000-8000-000000000101', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1840-03-11', '1926-01-19', 'Kolkata', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', 'b786bcbf-381a-4d7f-8ed9-826b9a84cff8', 'BIRTH', 'en', 'Dwijendranath Tagore', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', 'b786bcbf-381a-4d7f-8ed9-826b9a84cff8', 'BIRTH', 'hi-Deva', 'द्विजेन्द्रनाथ टैगोर', FALSE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('ef6ba6bb-00a7-436e-85de-e4b99b837aea', '20000000-0000-4000-8000-000000000101', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1842-06-01', '1923-01-09', 'Kolkata', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', 'ef6ba6bb-00a7-436e-85de-e4b99b837aea', 'BIRTH', 'en', 'Satyendranath Tagore', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', 'ef6ba6bb-00a7-436e-85de-e4b99b837aea', 'BIRTH', 'hi-Deva', 'सत्येंद्रनाथ टैगोर', FALSE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('6aa72783-681e-4a44-82bf-b58c7aa0bfb6', '20000000-0000-4000-8000-000000000101', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1849-05-04', '1925-03-04', 'Kolkata', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', '6aa72783-681e-4a44-82bf-b58c7aa0bfb6', 'BIRTH', 'en', 'Jyotirindranath Tagore', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', '6aa72783-681e-4a44-82bf-b58c7aa0bfb6', 'BIRTH', 'hi-Deva', 'ज्योतिरिन्द्रनाथ टैगोर', FALSE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('6db460ab-0ba8-4f28-8e19-eef12530ed04', '20000000-0000-4000-8000-000000000101', 'F', 'DECEASED', 'PUBLIC_DECEASED', '1847-08-28', '1920-01-01', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', '6db460ab-0ba8-4f28-8e19-eef12530ed04', 'BIRTH', 'en', 'Soudamini Debi', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', '6db460ab-0ba8-4f28-8e19-eef12530ed04', 'BIRTH', 'hi-Deva', 'सौदामिनी देवी', FALSE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('5c835bfb-3b52-4680-8381-24f9e12573e3', '20000000-0000-4000-8000-000000000101', 'F', 'DECEASED', 'PUBLIC_DECEASED', '1855-08-28', '1932-07-03', 'Kolkata', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', '5c835bfb-3b52-4680-8381-24f9e12573e3', 'BIRTH', 'en', 'Swarnakumari Devi', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', '5c835bfb-3b52-4680-8381-24f9e12573e3', 'BIRTH', 'hi-Deva', 'स्वर्णकुमारी देवी', FALSE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('dedc5434-efba-4e29-885f-c06a4d081a6b', '20000000-0000-4000-8000-000000000101', 'F', 'DECEASED', 'PUBLIC_DECEASED', '1893-11-05', '1969-01-09', 'Kolkata', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', 'dedc5434-efba-4e29-885f-c06a4d081a6b', 'BIRTH', 'en', 'Pratima Tagore', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', 'dedc5434-efba-4e29-885f-c06a4d081a6b', 'BIRTH', 'hi-Deva', 'प्रतिमा देवी', FALSE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('36a5a2ae-6cf5-4c52-87dc-3b28d56e0829', '20000000-0000-4000-8000-000000000101', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1820-01-01', '1854-01-01', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', '36a5a2ae-6cf5-4c52-87dc-3b28d56e0829', 'BIRTH', 'en', 'Girindranath Tagore', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('0b9c71d5-f5fc-467e-8353-d078d5e09487', '20000000-0000-4000-8000-000000000101', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1794-01-01', '1846-08-01', 'Kolkata', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', '0b9c71d5-f5fc-467e-8353-d078d5e09487', 'BIRTH', 'en', 'Dwarkanath Tagore', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', '0b9c71d5-f5fc-467e-8353-d078d5e09487', 'BIRTH', 'hi-Deva', 'द्वारकानाथ ठाकुर', FALSE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('bb52dd5a-560a-4481-8bb6-cd31d0e1aa61', '20000000-0000-4000-8000-000000000101', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1844-01-01', '1884-01-01', 'Kolkata', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', 'bb52dd5a-560a-4481-8bb6-cd31d0e1aa61', 'BIRTH', 'en', 'Hemendranath Tagore', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000101', 'bb52dd5a-560a-4481-8bb6-cd31d0e1aa61', 'BIRTH', 'hi-Deva', 'हेमेन्द्रनाथ टैगोर', FALSE)
ON CONFLICT DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('be10ee74-8c2b-4db6-85ef-614b1cb27895', '20000000-0000-4000-8000-000000000101', 'BIO_PARENTAGE', 'BIO_PARENT_OF', 'c5751a91-92d8-48df-8f3b-5ff803202927', 'bcc736fc-fddb-49f0-85be-5569a0fa8fa0', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('511618fd-4ff0-42aa-80dd-b14787b17591', '20000000-0000-4000-8000-000000000101', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '7429ac37-0d95-4a1f-848c-88d834c5d2f5', 'bcc736fc-fddb-49f0-85be-5569a0fa8fa0', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('19546262-77a8-493c-806f-74be36483040', '20000000-0000-4000-8000-000000000101', 'BIO_PARENTAGE', 'BIO_PARENT_OF', 'b841b592-7e82-4acc-8200-30b0c196c76b', 'c5751a91-92d8-48df-8f3b-5ff803202927', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('0d28b9e8-ddcd-42f9-8e4b-c29b2f3e4480', '20000000-0000-4000-8000-000000000101', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '0b9c71d5-f5fc-467e-8353-d078d5e09487', 'b841b592-7e82-4acc-8200-30b0c196c76b', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('388fd0c2-8cca-4ecc-895b-3c7fcce01139', '20000000-0000-4000-8000-000000000101', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '0b9c71d5-f5fc-467e-8353-d078d5e09487', 'edb926a9-b2a5-47d2-82ff-eaf6747a6452', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('089e2e63-7ace-4df8-8cbb-f84e6230033a', '20000000-0000-4000-8000-000000000101', 'BIO_PARENTAGE', 'BIO_PARENT_OF', 'b841b592-7e82-4acc-8200-30b0c196c76b', 'b786bcbf-381a-4d7f-8ed9-826b9a84cff8', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('1dea5f3a-154b-4522-8eda-748b5260c4cd', '20000000-0000-4000-8000-000000000101', 'BIO_PARENTAGE', 'BIO_PARENT_OF', 'b841b592-7e82-4acc-8200-30b0c196c76b', 'ef6ba6bb-00a7-436e-85de-e4b99b837aea', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('98b891d8-0abb-440c-88cb-953b04974f79', '20000000-0000-4000-8000-000000000101', 'BIO_PARENTAGE', 'BIO_PARENT_OF', 'b841b592-7e82-4acc-8200-30b0c196c76b', '6aa72783-681e-4a44-82bf-b58c7aa0bfb6', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('05b3678c-c6c7-4b38-8915-c018a163b7ec', '20000000-0000-4000-8000-000000000101', 'BIO_PARENTAGE', 'BIO_PARENT_OF', 'b841b592-7e82-4acc-8200-30b0c196c76b', '6db460ab-0ba8-4f28-8e19-eef12530ed04', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('4ef5d8e6-24ea-4923-88c2-0f2f08f8620d', '20000000-0000-4000-8000-000000000101', 'BIO_PARENTAGE', 'BIO_PARENT_OF', 'b841b592-7e82-4acc-8200-30b0c196c76b', '5c835bfb-3b52-4680-8381-24f9e12573e3', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('4e3f6d9b-f528-42c3-8b04-41b6386a1f62', '20000000-0000-4000-8000-000000000101', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '0b9c71d5-f5fc-467e-8353-d078d5e09487', '36a5a2ae-6cf5-4c52-87dc-3b28d56e0829', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('2cf1445f-97e0-4f34-8ecd-eb33f84a0a29', '20000000-0000-4000-8000-000000000101', 'BIO_PARENTAGE', 'BIO_PARENT_OF', 'b841b592-7e82-4acc-8200-30b0c196c76b', 'bb52dd5a-560a-4481-8bb6-cd31d0e1aa61', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('52b6a94b-0110-46b3-8947-f95ec310b2aa', '20000000-0000-4000-8000-000000000101', 'PARTNERSHIP', 'SPOUSE_OF', 'bcc736fc-fddb-49f0-85be-5569a0fa8fa0', 'dedc5434-efba-4e29-885f-c06a4d081a6b', 'ENDED_DEATH', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('f935bc2d-9414-4731-8ce7-308b83b6305a', '20000000-0000-4000-8000-000000000101', 'PARTNERSHIP', 'SPOUSE_OF', '7429ac37-0d95-4a1f-848c-88d834c5d2f5', 'c5751a91-92d8-48df-8f3b-5ff803202927', 'ENDED_DEATH', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO vaults (id, name, graph_version, terminology_pack, subscription_tier, billing_market, encrypted_dek, created_by)
VALUES ('20000000-0000-4000-8000-000000000102', 'Bhonsle Maratha Dynasty (Wikidata CC0)', 1, 'mr-IN', 'HOUSEHOLD_VAULT', 'IN', 'public-historical-vault-dek', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO vault_members (vault_id, user_id, role, branch_scope, two_fa_enabled)
VALUES ('20000000-0000-4000-8000-000000000102', '10000000-0000-4000-8000-000000000001', 'STEWARD', 'ALL', TRUE)
ON CONFLICT (vault_id, user_id) DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('713cfd91-543a-41d6-89b4-ba5d15723533', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1906-07-03', '1972-04-25', 'Saint Petersburg', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '713cfd91-543a-41d6-89b4-ba5d15723533', 'BIRTH', 'en', 'George Sanders', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '713cfd91-543a-41d6-89b4-ba5d15723533', 'BIRTH', 'hi-Deva', 'जॉर्ज सांडर्स', FALSE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('45178cb5-9819-45b3-82cd-5c7f1b7ad275', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1881-09-19', '1962-07-07', 'Budapest', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '45178cb5-9819-45b3-82cd-5c7f1b7ad275', 'BIRTH', 'en', 'Vilmos Gábor', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('780f4d9b-6f6e-47e8-818c-a45e45b74e64', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1887-12-25', '1979-01-03', 'San Antonio', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '780f4d9b-6f6e-47e8-818c-a45e45b74e64', 'BIRTH', 'en', 'Conrad Hilton', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('23b2bb69-4174-4d8e-89a9-896695583e87', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1914-09-10', '1988-10-31', 'Chicago', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '23b2bb69-4174-4d8e-89a9-896695583e87', 'BIRTH', 'en', 'Joshua S. Cosden, Jr.', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('1849c2c6-8a8f-4a7d-8fb1-dce61237d066', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1908-12-21', '2008-12-07', 'New York City', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '1849c2c6-8a8f-4a7d-8fb1-dce61237d066', 'BIRTH', 'en', 'Herbert Hutner', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('1dbe9357-9cf4-43ea-8ac4-5f8cc9d579db', '20000000-0000-4000-8000-000000000102', 'F', 'DECEASED', 'PUBLIC_DECEASED', '1896-09-30', '1997-04-01', 'Budapest', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '1dbe9357-9cf4-43ea-8ac4-5f8cc9d579db', 'BIRTH', 'en', 'Jolie Gabor', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('f914231e-33d4-4022-8b97-9587a34dc07c', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1926-11-12', '1991-08-13', 'Los Angeles', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', 'f914231e-33d4-4022-8b97-9587a34dc07c', 'BIRTH', 'en', 'Jack Ryan', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('eec1a8b8-5322-42ac-8421-e2bc3d96fd46', '20000000-0000-4000-8000-000000000102', 'F', 'DECEASED', 'PUBLIC_DECEASED', '1917-02-06', '2016-12-18', 'Budapest', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', 'eec1a8b8-5322-42ac-8421-e2bc3d96fd46', 'BIRTH', 'en', 'Zsa Zsa Gabor', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('4b15c9af-df97-49a3-876b-e6eeb1514fe4', '20000000-0000-4000-8000-000000000102', 'F', 'DECEASED', 'PUBLIC_DECEASED', '1947-03-10', '2015-01-05', 'New York City', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '4b15c9af-df97-49a3-876b-e6eeb1514fe4', 'BIRTH', 'en', 'Francesca Hilton', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('77951c6c-79d5-4f52-8018-56c26cdefeb9', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1899-02-01', '1967-01-12', 'Damascus', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '77951c6c-79d5-4f52-8018-56c26cdefeb9', 'BIRTH', 'en', 'Burhan Belge', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('6bc7e327-1bbb-4ade-8e07-1122fd57e7f8', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1891-02-09', '1958-05-19', 'Richmond', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '6bc7e327-1bbb-4ade-8e07-1122fd57e7f8', 'BIRTH', 'en', 'Ronald Colman', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('df18356a-0338-4380-8161-d9b5f154e3a1', '20000000-0000-4000-8000-000000000102', 'F', 'DECEASED', 'PUBLIC_DECEASED', '1906-10-14', '1968-11-01', 'London', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', 'df18356a-0338-4380-8161-d9b5f154e3a1', 'BIRTH', 'en', 'Benita Hume', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('35c03411-da18-4fe7-83e1-b22fda984313', '20000000-0000-4000-8000-000000000102', 'F', 'DECEASED', 'PUBLIC_DECEASED', '1919-02-11', '1995-07-04', 'Budapest', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '35c03411-da18-4fe7-83e1-b22fda984313', 'BIRTH', 'en', 'Eva Gabor', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('b18b6775-f064-414a-84ec-75c2587fdf31', '20000000-0000-4000-8000-000000000102', 'F', 'DECEASED', 'PUBLIC_DECEASED', '1898-06-20', '1995-11-27', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', 'b18b6775-f064-414a-84ec-75c2587fdf31', 'BIRTH', 'en', 'Rosemary J. Hilton', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('36c4cb7f-b603-45d8-8827-ab505785c8db', '20000000-0000-4000-8000-000000000102', 'F', 'DECEASED', 'PUBLIC_DECEASED', '1818-01-01', '1861-01-01', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '36c4cb7f-b603-45d8-8827-ab505785c8db', 'BIRTH', 'en', 'Karoline Hansdatter', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('533b59ee-f1d3-44c0-8e00-39a016c46b82', '20000000-0000-4000-8000-000000000102', 'F', 'DECEASED', 'PUBLIC_DECEASED', '1861-01-01', '1947-01-01', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '533b59ee-f1d3-44c0-8e00-39a016c46b82', 'BIRTH', 'en', 'Mary Genevieve Laufersweiler', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('90288370-d4b3-41a1-80c1-ada47afae3d8', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1926-07-06', '1969-03-31', 'Dallas', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '90288370-d4b3-41a1-80c1-ada47afae3d8', 'BIRTH', 'en', 'Conrad Hilton, Jr.', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('93d44d66-0537-4109-8235-9a05bb3a45ac', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1933-07-01', '2016-12-10', 'Dallas', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '93d44d66-0537-4109-8235-9a05bb3a45ac', 'BIRTH', 'en', 'Eric Hilton', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('8d5478b9-bc74-4a0b-89a6-8a0fb1ea52e0', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1892-01-01', '1957-01-01', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '8d5478b9-bc74-4a0b-89a6-8a0fb1ea52e0', 'BIRTH', 'en', 'Carl H. Hilton', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('2a837376-ef58-4ba1-8798-1341307b1830', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1903-01-01', '1970-01-01', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '2a837376-ef58-4ba1-8798-1341307b1830', 'BIRTH', 'en', 'Eric Otto Siepmann', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('100f768c-6932-4b9d-86d6-6c8af9413900', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1832-01-01', '1903-01-01', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '100f768c-6932-4b9d-86d6-6c8af9413900', 'BIRTH', 'en', 'Conrad Laufersweiler', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('9995692a-63dd-48ed-887d-0b7efbdac021', '20000000-0000-4000-8000-000000000102', 'F', 'DECEASED', 'PUBLIC_DECEASED', '1915-01-01', '1981-01-01', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '9995692a-63dd-48ed-887d-0b7efbdac021', 'BIRTH', 'en', 'Susan Larson', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('3f5634b7-815f-4798-89ed-1f2ab914f4b6', '20000000-0000-4000-8000-000000000102', 'F', 'DECEASED', 'PUBLIC_DECEASED', '1885-12-06', '1968-02-12', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '3f5634b7-815f-4798-89ed-1f2ab914f4b6', 'BIRTH', 'en', 'Felice A. Hilton', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('b17826b9-8c61-4412-8b67-e0a967922ca8', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1927-10-23', '2019-09-19', 'Dallas', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', 'b17826b9-8c61-4412-8b67-e0a967922ca8', 'BIRTH', 'en', 'Barron Hilton', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('15f75fc5-168a-43eb-8f8c-0e2c745ed6be', '20000000-0000-4000-8000-000000000102', 'F', 'DECEASED', 'PUBLIC_DECEASED', '1915-06-11', '1997-06-06', 'Budapest', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '15f75fc5-168a-43eb-8f8c-0e2c745ed6be', 'BIRTH', 'en', 'Magda Gabor', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('b81fb608-9d64-4f12-8752-531b4ddb638b', '20000000-0000-4000-8000-000000000102', 'F', 'DECEASED', 'PUBLIC_DECEASED', '1889-12-29', '1979-01-01', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', 'b81fb608-9d64-4f12-8752-531b4ddb638b', 'BIRTH', 'en', 'Eva C. Hilton', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('d164ec7f-e899-4636-86f0-a16bacc8787f', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1881-07-08', '1940-11-17', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', 'd164ec7f-e899-4636-86f0-a16bacc8787f', 'BIRTH', 'en', 'Joshua Seney Cosden', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('4b013f92-db7b-4fa7-874a-905d0a7e2ff9', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1883-01-01', '1934-08-29', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '4b013f92-db7b-4fa7-874a-905d0a7e2ff9', 'BIRTH', 'en', 'Thomas Mason Barron', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('ed97507b-73bb-41bb-83a8-29ec0e7cef51', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1901-01-01', '1929-01-01', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', 'ed97507b-73bb-41bb-83a8-29ec0e7cef51', 'BIRTH', 'en', 'August H. Hilton', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('1bedcb51-1564-4217-894d-61fb09140013', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1854-01-01', '1919-01-01', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '1bedcb51-1564-4217-894d-61fb09140013', 'BIRTH', 'en', 'Augustus Halvorsen Hilton', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('8877d79b-725c-47b1-8b3b-888c9236ef5a', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1895-01-01', '1897-01-01', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '8877d79b-725c-47b1-8b3b-888c9236ef5a', 'BIRTH', 'en', 'Julian Hilton', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('0d432250-066c-4ed6-822c-a7405c1fd801', '20000000-0000-4000-8000-000000000102', 'F', 'DECEASED', 'PUBLIC_DECEASED', '1880-01-10', '1972-11-09', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '0d432250-066c-4ed6-822c-a7405c1fd801', 'BIRTH', 'en', 'Mary Mulligan', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('e0708ebf-16ee-4e9d-80ec-24a926a9d8d5', '20000000-0000-4000-8000-000000000102', 'F', 'DECEASED', 'PUBLIC_DECEASED', NULL, '1917-01-01', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', 'e0708ebf-16ee-4e9d-80ec-24a926a9d8d5', 'BIRTH', 'en', 'Caroline Wasem', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('f9bf48e8-a196-4012-8e2f-8291bf65a671', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', NULL, '1967-01-22', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', 'f9bf48e8-a196-4012-8e2f-8291bf65a671', 'BIRTH', 'en', 'Tony Gallucci', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('8dbdb55c-09ef-40f4-8ede-e168057526a7', '20000000-0000-4000-8000-000000000102', 'F', 'DECEASED', 'PUBLIC_DECEASED', '1906-01-30', '2003-02-22', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '8dbdb55c-09ef-40f4-8ede-e168057526a7', 'BIRTH', 'en', 'Helen A. Hilton', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('d6be5b00-74f1-4096-8679-886c3c1202e8', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1810-03-11', '1864-10-15', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', 'd6be5b00-74f1-4096-8679-886c3c1202e8', 'BIRTH', 'en', 'Halvor Nilsen', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('18c0044c-b903-419a-8fd2-88696c934dce', '20000000-0000-4000-8000-000000000102', 'M', 'DECEASED', 'PUBLIC_DECEASED', '1902-01-01', '1944-05-22', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '18c0044c-b903-419a-8fd2-88696c934dce', 'BIRTH', 'en', 'Jan Bychowski', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO persons (id, vault_id, gender, living_status, privacy_class, birth_date, death_date, hometown, created_by)
VALUES ('1b97c7c1-1bbc-4d19-8a9f-bba518d7f142', '20000000-0000-4000-8000-000000000102', 'F', 'DECEASED', 'PUBLIC_DECEASED', '1906-01-01', '1966-01-01', NULL, '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO person_names (vault_id, person_id, name_type, lang_script, full_name, is_primary)
VALUES ('20000000-0000-4000-8000-000000000102', '1b97c7c1-1bbc-4d19-8a9f-bba518d7f142', 'BIRTH', 'en', 'Mary Adelaide Barron', TRUE)
ON CONFLICT DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('f42d6e53-2eb1-4665-8de7-a5c4a383819e', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '1bedcb51-1564-4217-894d-61fb09140013', '780f4d9b-6f6e-47e8-818c-a45e45b74e64', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('63f55947-1a8c-45ff-8f93-f4f26e8ff680', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '533b59ee-f1d3-44c0-8e00-39a016c46b82', '780f4d9b-6f6e-47e8-818c-a45e45b74e64', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('6898ffa4-f83d-4e3d-8348-dc3c7f3e12c4', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', 'd164ec7f-e899-4636-86f0-a16bacc8787f', '23b2bb69-4174-4d8e-89a9-896695583e87', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('290c5803-b548-409a-8b12-4ee9145e8873', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '45178cb5-9819-45b3-82cd-5c7f1b7ad275', 'eec1a8b8-5322-42ac-8421-e2bc3d96fd46', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('2f13b16e-d08e-4b54-8b03-e03c8dc9c8a7', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '1dbe9357-9cf4-43ea-8ac4-5f8cc9d579db', 'eec1a8b8-5322-42ac-8421-e2bc3d96fd46', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('1f40dedd-331b-4c65-8ca2-4674b06fe0ac', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '780f4d9b-6f6e-47e8-818c-a45e45b74e64', '4b15c9af-df97-49a3-876b-e6eeb1514fe4', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('b28981de-69d4-4cb8-84d0-926946d48369', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', 'eec1a8b8-5322-42ac-8421-e2bc3d96fd46', '4b15c9af-df97-49a3-876b-e6eeb1514fe4', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('3c31f2a2-0d48-4de2-8a96-4bb3d6ed65a2', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '45178cb5-9819-45b3-82cd-5c7f1b7ad275', '35c03411-da18-4fe7-83e1-b22fda984313', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('13b656e3-0e51-4f03-8b8a-72dc6106b345', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '1dbe9357-9cf4-43ea-8ac4-5f8cc9d579db', '35c03411-da18-4fe7-83e1-b22fda984313', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('ee2a6e45-6fc4-4d39-8b67-dcb0f57b3aa2', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '1bedcb51-1564-4217-894d-61fb09140013', 'b18b6775-f064-414a-84ec-75c2587fdf31', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('abe03192-f40c-4228-8556-ec9bf5da1cb5', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '533b59ee-f1d3-44c0-8e00-39a016c46b82', 'b18b6775-f064-414a-84ec-75c2587fdf31', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('ef500bcb-f6e7-441c-8c42-15ab0503289c', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '100f768c-6932-4b9d-86d6-6c8af9413900', '533b59ee-f1d3-44c0-8e00-39a016c46b82', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('7994d389-78be-4050-8fb8-11581ba1ccd1', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', 'e0708ebf-16ee-4e9d-80ec-24a926a9d8d5', '533b59ee-f1d3-44c0-8e00-39a016c46b82', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('3233ed14-8697-4c57-8c31-939f0329493d', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '780f4d9b-6f6e-47e8-818c-a45e45b74e64', '90288370-d4b3-41a1-80c1-ada47afae3d8', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('b5508f06-3145-4ad0-8d49-7c992311e6bb', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '1b97c7c1-1bbc-4d19-8a9f-bba518d7f142', '90288370-d4b3-41a1-80c1-ada47afae3d8', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('c8decf26-f512-49a3-8c71-23fd1ab4b193', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '780f4d9b-6f6e-47e8-818c-a45e45b74e64', '93d44d66-0537-4109-8235-9a05bb3a45ac', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('63336233-18ac-4af3-8655-f1c773432291', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '1b97c7c1-1bbc-4d19-8a9f-bba518d7f142', '93d44d66-0537-4109-8235-9a05bb3a45ac', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('26c298ab-d6b1-4bad-809d-d62d98b606d5', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '1bedcb51-1564-4217-894d-61fb09140013', '8d5478b9-bc74-4a0b-89a6-8a0fb1ea52e0', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('62b4100f-d26e-4d67-83e5-b32881642c1d', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '533b59ee-f1d3-44c0-8e00-39a016c46b82', '8d5478b9-bc74-4a0b-89a6-8a0fb1ea52e0', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('147c8d36-d589-47b7-8dd4-04bd8bd5eed6', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '1bedcb51-1564-4217-894d-61fb09140013', '3f5634b7-815f-4798-89ed-1f2ab914f4b6', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('6cd3cdd2-e81c-4202-8a08-72fd9e1999d5', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '533b59ee-f1d3-44c0-8e00-39a016c46b82', '3f5634b7-815f-4798-89ed-1f2ab914f4b6', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('37217f88-9095-4590-8183-9c0cd9e29353', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '780f4d9b-6f6e-47e8-818c-a45e45b74e64', 'b17826b9-8c61-4412-8b67-e0a967922ca8', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('76ae2298-c4f7-490f-899e-37dc247e4de1', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '1b97c7c1-1bbc-4d19-8a9f-bba518d7f142', 'b17826b9-8c61-4412-8b67-e0a967922ca8', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('70276244-f726-4037-87c7-7564a66d9f99', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '45178cb5-9819-45b3-82cd-5c7f1b7ad275', '15f75fc5-168a-43eb-8f8c-0e2c745ed6be', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('ccb6636a-a775-4af4-8f06-26247a034ae9', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '1dbe9357-9cf4-43ea-8ac4-5f8cc9d579db', '15f75fc5-168a-43eb-8f8c-0e2c745ed6be', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('760ed2ff-80da-4643-859b-639c8f23639e', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '1bedcb51-1564-4217-894d-61fb09140013', 'b81fb608-9d64-4f12-8752-531b4ddb638b', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('4a027dde-fa36-461b-8992-8fb9f04d6561', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '533b59ee-f1d3-44c0-8e00-39a016c46b82', 'b81fb608-9d64-4f12-8752-531b4ddb638b', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('3944da31-03c1-4fda-8334-7b09c572b6e9', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '1bedcb51-1564-4217-894d-61fb09140013', 'ed97507b-73bb-41bb-83a8-29ec0e7cef51', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('153b35f3-4bf7-418e-8ede-06b805ba0bde', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '533b59ee-f1d3-44c0-8e00-39a016c46b82', 'ed97507b-73bb-41bb-83a8-29ec0e7cef51', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('4a70f508-5354-4b8e-838f-15ecd00ea681', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', 'd6be5b00-74f1-4096-8679-886c3c1202e8', '1bedcb51-1564-4217-894d-61fb09140013', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('f5b1e31e-0bf9-4691-83eb-d556f1f94f05', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '36c4cb7f-b603-45d8-8827-ab505785c8db', '1bedcb51-1564-4217-894d-61fb09140013', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('19d2b158-705d-4d32-8700-0e37fb9a8b1f', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '1bedcb51-1564-4217-894d-61fb09140013', '8877d79b-725c-47b1-8b3b-888c9236ef5a', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('ab4a4aad-45dc-406b-8356-51c214040926', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '533b59ee-f1d3-44c0-8e00-39a016c46b82', '8877d79b-725c-47b1-8b3b-888c9236ef5a', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('abd787b2-6d7c-4b65-8138-a873816549f6', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '1bedcb51-1564-4217-894d-61fb09140013', '8dbdb55c-09ef-40f4-8ede-e168057526a7', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('95899155-a589-4a4f-840d-0ca40d70a6ab', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '533b59ee-f1d3-44c0-8e00-39a016c46b82', '8dbdb55c-09ef-40f4-8ede-e168057526a7', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('65ee959f-5e85-4a78-86bb-89864a74007c', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '4b013f92-db7b-4fa7-874a-905d0a7e2ff9', '1b97c7c1-1bbc-4d19-8a9f-bba518d7f142', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('4e71c38d-03ba-460f-8937-9f56182d7fcc', '20000000-0000-4000-8000-000000000102', 'BIO_PARENTAGE', 'BIO_PARENT_OF', '0d432250-066c-4ed6-822c-a7405c1fd801', '1b97c7c1-1bbc-4d19-8a9f-bba518d7f142', 'ACTIVE', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('e93f9aaa-9048-453e-8f7f-306d84cde755', '20000000-0000-4000-8000-000000000102', 'PARTNERSHIP', 'SPOUSE_OF', '713cfd91-543a-41d6-89b4-ba5d15723533', 'eec1a8b8-5322-42ac-8421-e2bc3d96fd46', 'ENDED_DEATH', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('46a1c2d6-00ee-4248-81ec-eaf8eb3078fb', '20000000-0000-4000-8000-000000000102', 'PARTNERSHIP', 'SPOUSE_OF', '713cfd91-543a-41d6-89b4-ba5d15723533', 'df18356a-0338-4380-8161-d9b5f154e3a1', 'ENDED_DEATH', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('d5e03007-8446-4215-8e99-449968559457', '20000000-0000-4000-8000-000000000102', 'PARTNERSHIP', 'SPOUSE_OF', '15f75fc5-168a-43eb-8f8c-0e2c745ed6be', '713cfd91-543a-41d6-89b4-ba5d15723533', 'ENDED_DEATH', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('e9d84825-8655-4a3c-8b50-c34e10878e5f', '20000000-0000-4000-8000-000000000102', 'PARTNERSHIP', 'SPOUSE_OF', '1dbe9357-9cf4-43ea-8ac4-5f8cc9d579db', '45178cb5-9819-45b3-82cd-5c7f1b7ad275', 'ENDED_DEATH', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('8bd8023b-6c35-4bd2-8a99-9e7613f5781c', '20000000-0000-4000-8000-000000000102', 'PARTNERSHIP', 'SPOUSE_OF', '713cfd91-543a-41d6-89b4-ba5d15723533', '9995692a-63dd-48ed-887d-0b7efbdac021', 'ENDED_DEATH', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('6835a91c-a992-45f3-8d70-5dd46d450ce2', '20000000-0000-4000-8000-000000000102', 'PARTNERSHIP', 'SPOUSE_OF', '780f4d9b-6f6e-47e8-818c-a45e45b74e64', 'eec1a8b8-5322-42ac-8421-e2bc3d96fd46', 'ENDED_DEATH', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('e36c6486-db7c-43e9-8c64-3459678f0aa3', '20000000-0000-4000-8000-000000000102', 'PARTNERSHIP', 'SPOUSE_OF', '1b97c7c1-1bbc-4d19-8a9f-bba518d7f142', '780f4d9b-6f6e-47e8-818c-a45e45b74e64', 'ENDED_DEATH', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('927f4b82-ded3-4a10-8b73-7e7c00ecca1f', '20000000-0000-4000-8000-000000000102', 'PARTNERSHIP', 'SPOUSE_OF', '23b2bb69-4174-4d8e-89a9-896695583e87', 'eec1a8b8-5322-42ac-8421-e2bc3d96fd46', 'ENDED_DEATH', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('f7633546-c3a8-479e-81d2-f69c0c4d5f7a', '20000000-0000-4000-8000-000000000102', 'PARTNERSHIP', 'SPOUSE_OF', '1849c2c6-8a8f-4a7d-8fb1-dce61237d066', 'eec1a8b8-5322-42ac-8421-e2bc3d96fd46', 'ENDED_DEATH', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('7160d2cb-30e4-4d23-804c-07cd9c5c88b1', '20000000-0000-4000-8000-000000000102', 'PARTNERSHIP', 'SPOUSE_OF', 'eec1a8b8-5322-42ac-8421-e2bc3d96fd46', 'f914231e-33d4-4022-8b97-9587a34dc07c', 'ENDED_DEATH', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('291479a6-d648-41db-80eb-6268ffc8985c', '20000000-0000-4000-8000-000000000102', 'PARTNERSHIP', 'SPOUSE_OF', '77951c6c-79d5-4f52-8018-56c26cdefeb9', 'eec1a8b8-5322-42ac-8421-e2bc3d96fd46', 'ENDED_DEATH', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('4f015a5a-5d1e-4e3e-82b3-df7d613e96f7', '20000000-0000-4000-8000-000000000102', 'PARTNERSHIP', 'SPOUSE_OF', '6bc7e327-1bbb-4ade-8e07-1122fd57e7f8', 'df18356a-0338-4380-8161-d9b5f154e3a1', 'ENDED_DEATH', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('36433e39-5c19-4887-8cb1-128f87b1c8cd', '20000000-0000-4000-8000-000000000102', 'PARTNERSHIP', 'SPOUSE_OF', '2a837376-ef58-4ba1-8798-1341307b1830', 'df18356a-0338-4380-8161-d9b5f154e3a1', 'ENDED_DEATH', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('0eaac10a-df85-4bbb-8337-42352fcb587d', '20000000-0000-4000-8000-000000000102', 'PARTNERSHIP', 'SPOUSE_OF', '1bedcb51-1564-4217-894d-61fb09140013', '533b59ee-f1d3-44c0-8e00-39a016c46b82', 'ENDED_DEATH', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('1e56a574-0cdb-4ab1-8ba3-3a32064cfd55', '20000000-0000-4000-8000-000000000102', 'PARTNERSHIP', 'SPOUSE_OF', '15f75fc5-168a-43eb-8f8c-0e2c745ed6be', 'f9bf48e8-a196-4012-8e2f-8291bf65a671', 'ENDED_DEATH', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
INSERT INTO relationships (id, vault_id, graph_domain, rel_type, from_person_id, to_person_id, historical_status, created_by)
VALUES ('1785807d-d40f-47e3-8781-775d91bceb64', '20000000-0000-4000-8000-000000000102', 'PARTNERSHIP', 'SPOUSE_OF', '15f75fc5-168a-43eb-8f8c-0e2c745ed6be', '18c0044c-b903-419a-8fd2-88696c934dce', 'ENDED_DEATH', '10000000-0000-4000-8000-000000000001')
ON CONFLICT (id) DO NOTHING;
COMMIT;
