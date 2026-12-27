// All calls to our server. RTK Query makes one React hook for each entry below,
// remembers the answers, and loads them again when a tag is marked as outdated.
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { oneAtATime } from "./lib/oneAtATime.js";

// These calls answer with the new state, so we can show it without asking again.
const showNew = (query, pick) => async (_, { dispatch, queryFulfilled }) => {
  try {
    const { data } = await queryFulfilled;
    dispatch(api.util.upsertQueryData(query, undefined, pick(data)));
  } catch {
    // The form or button that made the call shows the error.
  }
};
const showNewAccount = showNew("getAccount", ({ user }) => user);
const showNewFavourites = showNew("getFavourites", ({ songs }) => songs);

// Another person has other saved things.
const newPerson = { invalidatesTags: ["Favourites", "Parts"], onQueryStarted: showNewAccount };

export const api = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({ baseUrl: "/api", timeout: 25_000 }),
  tagTypes: ["Favourites", "Parts"],
  endpoints: (build) => ({
    getFeatures: build.query({ query: () => "/features" }),
    getSongs: build.query({
      query: (params) => ({ url: "/songs", params }),
      transformResponse: ({ songs }) => songs,
      keepUnusedDataFor: 600,
    }),

    // ---- the person
    getAccount: build.query({
      query: () => "/account",
      transformResponse: ({ user }) => user,
    }),
    startAsGuest: build.mutation({
      query: () => ({ url: "/account/guest", method: "POST" }),
      onQueryStarted: showNewAccount,
    }),
    signUp: build.mutation({
      query: (body) => ({ url: "/account", method: "POST", body }),
      ...newPerson,
    }),
    logIn: build.mutation({
      query: (body) => ({ url: "/account/session", method: "POST", body }),
      ...newPerson,
    }),
    logOut: build.mutation({
      query: () => ({ url: "/account/session", method: "DELETE" }),
      ...newPerson,
    }),
    changeAccount: build.mutation({
      query: (body) => ({ url: "/account", method: "PATCH", body }),
      onQueryStarted: showNewAccount,
    }),
    forgotPassword: build.mutation({
      query: (body) => ({ url: "/account/forgot", method: "POST", body }),
    }),
    resetPassword: build.mutation({
      query: (body) => ({ url: "/account/reset", method: "POST", body }),
      ...newPerson,
    }),

    // ---- what the person saved
    getFavourites: build.query({
      query: () => "/favourites",
      transformResponse: ({ songs }) => songs,
      providesTags: ["Favourites"],
    }),
    addFavourite: build.mutation({
      query: (songId) => ({ url: `/favourites/${songId}`, method: "PUT" }),
      onQueryStarted: showNewFavourites,
    }),
    removeFavourite: build.mutation({
      query: (songId) => ({ url: `/favourites/${songId}`, method: "DELETE" }),
      onQueryStarted: showNewFavourites,
    }),
    getParts: build.query({
      query: () => "/parts",
      transformResponse: ({ parts }) => parts,
      providesTags: ["Parts"],
    }),
    addPart: build.mutation({
      query: (body) => ({ url: "/parts", method: "POST", body }),
      invalidatesTags: ["Parts"],
    }),
    removePart: build.mutation({
      query: (id) => ({ url: `/parts/${id}`, method: "DELETE" }),
      invalidatesTags: ["Parts"],
    }),
  }),
});

export const {
  useGetFeaturesQuery, useGetSongsQuery,
  useGetAccountQuery, useStartAsGuestMutation, useSignUpMutation, useLogInMutation, useLogOutMutation,
  useChangeAccountMutation, useForgotPasswordMutation, useResetPasswordMutation,
  useGetFavouritesQuery, useAddFavouriteMutation, useRemoveFavouriteMutation,
  useGetPartsQuery, useAddPartMutation, useRemovePartMutation,
} = api;

// The message to show when a call fails.
export const reason = (error) =>
  error?.data?.message ||
  (error?.status === "TIMEOUT_ERROR"
    ? "The server took too long to answer. Please try again."
    : "The server cannot be reached. Check your connection and try again.");

// Saving needs an account, so somebody without one becomes a guest first. Two hearts
// pressed together must become the same guest, or the first one is left with a guest
// that nobody can reach any more.
const becomeGuest = oneAtATime();
export const useAccountForSaving = () => {
  const { data: user } = useGetAccountQuery();
  const [startAsGuest] = useStartAsGuestMutation();
  return async () => user ?? (await becomeGuest(() => startAsGuest().unwrap())).user;
};

// False when the server has no database. Then the site only plays.
export const useCanSave = () => useGetFeaturesQuery().data?.accounts !== false;
