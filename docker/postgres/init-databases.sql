-- Creates one database per microservice (database-per-service pattern).
-- Runs automatically only on a FRESH postgres volume (docker-entrypoint-initdb.d).
-- For an already-initialised volume, create these manually, e.g.:
--   docker exec -i ecommerce-postgres psql -U ecommerce -d ecommerce < docker/postgres/init-databases.sql

CREATE DATABASE user_db;
CREATE DATABASE product_db;
CREATE DATABASE inventory_db;
CREATE DATABASE cart_db;
CREATE DATABASE order_db;
