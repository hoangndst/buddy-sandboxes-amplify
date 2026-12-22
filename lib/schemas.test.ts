import assert from "node:assert/strict"
import test from "node:test"
import { threadDetailSchema } from "./schemas.ts"

test("thread turns retain execution status for active chat rendering", () => {
  const result = threadDetailSchema.parse({
    thread: {
      id: "thread-1",
      title: "Chat",
      status: "sleeping",
      workspaceName: "workspace-1",
      namespace: "namespace-1",
    },
    turns: [
      {
        taskId: "task-1",
        executionId: "execution-1",
        executionStatus: "running",
        prompt: "Continue",
        status: "sleeping",
      },
    ],
  })

  assert.equal(result.turns?.[0]?.executionStatus, "running")
})
