CREATE TABLE "customer_support_message" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"sender_id" text,
	"sender_type" text NOT NULL,
	"sender_name" text,
	"content" text NOT NULL,
	"message_type" text DEFAULT 'text',
	"attachment_url" text,
	"is_read" boolean DEFAULT false,
	"read_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "customer_support_session" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"guest_id" text,
	"guest_email" text,
	"guest_name" text,
	"status" text DEFAULT 'open' NOT NULL,
	"subject" text,
	"priority" text DEFAULT 'normal',
	"assigned_to" text,
	"last_activity_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "customer_support_message" ADD CONSTRAINT "customer_support_message_session_id_customer_support_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."customer_support_session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_support_message" ADD CONSTRAINT "customer_support_message_sender_id_user_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_support_session" ADD CONSTRAINT "customer_support_session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_support_session" ADD CONSTRAINT "customer_support_session_assigned_to_user_id_fk" FOREIGN KEY ("assigned_to") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "customer_support_message_session_id_idx" ON "customer_support_message" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "customer_support_message_sender_id_idx" ON "customer_support_message" USING btree ("sender_id");--> statement-breakpoint
CREATE INDEX "customer_support_message_created_at_idx" ON "customer_support_message" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "customer_support_session_user_id_idx" ON "customer_support_session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "customer_support_session_guest_id_idx" ON "customer_support_session" USING btree ("guest_id");--> statement-breakpoint
CREATE INDEX "customer_support_session_status_idx" ON "customer_support_session" USING btree ("status");--> statement-breakpoint
CREATE INDEX "customer_support_session_assigned_to_idx" ON "customer_support_session" USING btree ("assigned_to");