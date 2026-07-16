import { z } from "zod";

const ownerIdSchema = z.string().trim().min(1, "Owner ID is required");
const courseNameSchema = z.string().trim().min(1, "Course name is required");

export type Course = {
  id: string;
  ownerId: string;
  name: string;
};

export type NewCourse = Pick<Course, "ownerId" | "name">;

export interface CourseRepository {
  findByOwner(ownerId: string): Promise<Course[]>;
  create(course: NewCourse): Promise<Course>;
}

export async function listCourses(
  repo: CourseRepository,
  ownerId: string,
): Promise<Course[]> {
  const validatedOwnerId = ownerIdSchema.parse(ownerId);
  const courses = await repo.findByOwner(validatedOwnerId);

  return courses.filter((course) => course.ownerId === validatedOwnerId);
}

export async function createCourse(
  repo: CourseRepository,
  ownerId: string,
  name: string,
): Promise<Course> {
  return repo.create({
    ownerId: ownerIdSchema.parse(ownerId),
    name: courseNameSchema.parse(name),
  });
}
