CREATE EXTENSION IF NOT EXISTS vector;--> statement-breakpoint
CREATE TYPE "public"."raptor_node_kind" AS ENUM('summary', 'root');--> statement-breakpoint
CREATE TABLE "raptor_nodes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"course_id" uuid NOT NULL,
	"document_id" uuid,
	"parent_id" uuid,
	"level" integer NOT NULL,
	"kind" "raptor_node_kind" DEFAULT 'summary' NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"embedding" vector(1024) NOT NULL,
	"child_chunk_ids" text[] NOT NULL,
	"child_node_ids" text[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "chunks" ADD COLUMN "embedding" vector(1024);--> statement-breakpoint
ALTER TABLE "raptor_nodes" ADD CONSTRAINT "raptor_nodes_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "raptor_nodes" ADD CONSTRAINT "raptor_nodes_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "raptor_nodes_owner_course_idx" ON "raptor_nodes" USING btree ("owner_id","course_id");--> statement-breakpoint
CREATE INDEX "raptor_nodes_parent_idx" ON "raptor_nodes" USING btree ("parent_id");
