import { describe, expect, it, vi } from "vitest";

import {
  createCourse,
  listCourses,
  type Course,
  type CourseRepository,
} from "./service";

function course(overrides: Partial<Course> = {}): Course {
  return {
    id: "course-a",
    ownerId: "user-a",
    name: "高等数学",
    ...overrides,
  };
}

describe("listCourses", () => {
  it("never returns another user's course", async () => {
    const repo: CourseRepository = {
      findByOwner: vi.fn().mockResolvedValue([
        course(),
        course({
          id: "course-b",
          ownerId: "user-b",
          name: "数据结构",
        }),
      ]),
      create: vi.fn(),
    };

    await expect(listCourses(repo, "user-a")).resolves.toEqual([course()]);
    expect(repo.findByOwner).toHaveBeenCalledWith("user-a");
  });

  it("rejects an empty owner id", async () => {
    const repo: CourseRepository = {
      findByOwner: vi.fn(),
      create: vi.fn(),
    };

    await expect(listCourses(repo, " ")).rejects.toThrow(
      "Owner ID is required",
    );
    expect(repo.findByOwner).not.toHaveBeenCalled();
  });
});

describe("createCourse", () => {
  it("creates a trimmed course name for the supplied owner", async () => {
    const createdCourse = course();
    const repo: CourseRepository = {
      findByOwner: vi.fn(),
      create: vi.fn().mockResolvedValue(createdCourse),
    };

    await expect(
      createCourse(repo, "user-a", "  高等数学  "),
    ).resolves.toEqual(createdCourse);
    expect(repo.create).toHaveBeenCalledWith({
      ownerId: "user-a",
      name: "高等数学",
    });
  });

  it("rejects a blank course name before calling the repository", async () => {
    const repo: CourseRepository = {
      findByOwner: vi.fn(),
      create: vi.fn(),
    };

    await expect(createCourse(repo, "user-a", "   ")).rejects.toThrow(
      "Course name is required",
    );
    expect(repo.create).not.toHaveBeenCalled();
  });

  it("rejects an empty owner id before calling the repository", async () => {
    const repo: CourseRepository = {
      findByOwner: vi.fn(),
      create: vi.fn(),
    };

    await expect(createCourse(repo, "", "高等数学")).rejects.toThrow(
      "Owner ID is required",
    );
    expect(repo.create).not.toHaveBeenCalled();
  });
});
