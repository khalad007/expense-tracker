CREATE TABLE `budgets` (
	`id` text PRIMARY KEY,
	`category_id` text,
	`amount` integer NOT NULL,
	`currency` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT `fk_budgets_category_id_categories_id_fk` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE CASCADE,
	CONSTRAINT `budgets_category_currency` UNIQUE(`category_id`,`currency`),
	CONSTRAINT "budgets_positive_minor_units" CHECK(typeof("amount") = 'integer' AND "amount" BETWEEN 1 AND 9007199254740991)
);
