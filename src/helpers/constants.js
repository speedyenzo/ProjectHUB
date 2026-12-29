const UserRolesEnums = {
  ADMIN: "admin",
  PROJECT_ADMIN: "project_admin",
  USER: "user",
};

const TaskStatusEnums = {
  TODO: "todo",
  IN_PROGRESS: "in_prgress",
  COMPLETED: "completed",
};

const AvailableUserRoles = Object.values(UserRolesEnums);
const AvailableTaskStatuses = Object.values(TaskStatusEnums);

module.exports = {
  UserRolesEnums,
  TaskStatusEnums,
  AvailableTaskStatuses,
  AvailableUserRoles,
};
