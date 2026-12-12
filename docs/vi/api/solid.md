---
title: Solid
description: useFetchData và useMutateData trên @tanstack/solid-query, với query key lấy từ config và huỷ request qua signal của query.
order: 6
---

`@js-stack/api/solid` có các hook trên `@tanstack/solid-query` 6 (bản dành cho Solid 2). Đặt một `QueryClientProvider` phía trên chúng, hoặc truyền `queryClient`.

## useFetchData {#use-fetch-data}

```tsx
import { useFetchData } from "@js-stack/api/solid";
import { api } from "./api";

function UserCard(props: { id: number }) {
  const user = useFetchData<User>({
    apiConfig: () => ({ path: `/users/${props.id}` }),
    queryOptions: { staleTime: 60000 },
    client: api,
  });
  return (
    <Show when={user.data} fallback={<p>Đang tải…</p>}>
      {(u) => <p>{u().name}</p>}
    </Show>
  );
}
```

| Option | Là gì |
| --- | --- |
| `apiConfig` | Request, hoặc một accessor của nó. Với accessor, query đi theo nó: config mới là query key mới và request mới. |
| `queryOptions` | Option của `useQuery` (`enabled`, `staleTime`, `select`, ...) trừ `queryFn`, hoặc một accessor của chúng. `queryKey` là tuỳ chọn. |
| `client` | Client gửi request. Mặc định: `fetchApi`. |
| `queryClient` | Một accessor của `QueryClient`. Mặc định: của provider. |

Nó trả về những gì `useQuery` trả về; `error` là một `ApiError`.

## Query key {#query-keys}

Key là `queryOptions.queryKey`, nếu không thì `apiQueryKey(config)`: `[url, { method, params, body }]`, trong đó `url` là `url`, hoặc `baseUrl` và `path` nối lại. `baseUrl` của client và các header không thuộc key.

URL đứng đầu, nên một tiền tố khớp mọi query của một URL, bất kể params:

```ts
queryClient.invalidateQueries({ queryKey: ["/users"] });
```

## Huỷ request {#cancellation}

`signal` của query được truyền cho request, nên một query bị huỷ (key mới, component bị unmount, `cancelQueries`) sẽ huỷ request.

## useMutateData {#use-mutate-data}

```tsx
import { useMutateData } from "@js-stack/api/solid";

const save = useMutateData<User, Partial<User>>({
  apiConfig: { path: "/me", method: "PATCH" },
  mutationOptions: {
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/me"] });
    },
  },
  client: api,
});

await save.mutate({ name: "An" }); // PATCH /me với body JSON
```

`apiConfig` là một config (biến của `mutate` thành `body` của nó) hoặc một hàm nhận biến và trả về cả config:

```ts
const remove = useMutateData<void, number>({
  apiConfig: (id) => ({ path: `/items/${id}`, method: "DELETE" }),
  client: api,
});
```

`mutationOptions` nhận các option của `useMutation` trừ `mutationFn`, hoặc một accessor của chúng.

## createApiHooks {#create-api-hooks}

Cả hai hook gắn với một client, để component không phải truyền `client`:

```ts
// api.ts
export const api = createApiClient({ baseUrl, auth });
export const { useFetchData, useMutateData } = createApiHooks(api);
```
